import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useI18n } from '../../localization/i18n';
import {
  cleanAndConvertSpokenName,
  getLocalizedNativeName,
  transliterateName,
} from '../../localization/nameTransliteration';
import { toggleVoiceNameRecognition } from '../../localization/voiceNameCapture';
import { PlaceLocation } from '../../core/jataka/odisha_geography_db';
import { parseDateTimeWithTimezone } from '../../core/jataka/kundali_engine';
import { resolveBirthTzOffset } from '../../core/geo/birthTimeZone';
import { getLocalSolarDayInfo } from '../../core/astronomy/solar_lunar';
import { formatSignDMS, getLocalizedPlanet, JatakaLang } from '../../core/jataka/jataka_localization';
import { formatCityWithState, getStateTrilingualName, inferStateFromLocation } from '../../core/panjika/odia_calendar_engine';
import { PlanetName } from '../../types/jataka';
import { LocationSearchBox } from './LocationSearchBox';
import { BirthClockChoice } from './BirthClockChoice';
import { RashiEmblem } from './RashiEmblem';
import {
  User,
  Calendar,
  Clock,
  Sparkles,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Camera,
  Mic,
  MicOff,
  X,
} from 'lucide-react';

const ELEMENT_TRILINGUAL: Record<'Agni' | 'Prithvi' | 'Vayu' | 'Jala', { or: string; hi: string; en: string }> = {
  Agni:    { or: 'ଅଗ୍ନି ତତ୍ତ୍ୱ', hi: 'अग्नि तत्त्व', en: 'Fire Element' },
  Prithvi: { or: 'ପୃଥିବୀ ତତ୍ତ୍ୱ', hi: 'पृथ्वी तत्त्व', en: 'Earth Element' },
  Vayu:    { or: 'ବାୟୁ ତତ୍ତ୍ୱ', hi: 'वायु तत्त्व', en: 'Air Element' },
  Jala:    { or: 'ଜଳ ତତ୍ତ୍ୱ', hi: 'जल तत्त्व', en: 'Water Element' },
};

interface Props {
  nativeName: string;
  setNativeName: (n: string, opts?: { fromLangSync?: boolean }) => void;
  nativePhotoUrl?: string;
  setNativePhotoUrl?: (url: string) => void;
  gender: 'male' | 'female' | 'other';
  setGender: (g: 'male' | 'female' | 'other') => void;
  birthDateStr: string;
  setBirthDateStr: (d: string) => void;
  birthTimeStr: string;
  setBirthTimeStr: (t: string) => void;
  selectedLocation: PlaceLocation;
  onSelectLocation: (loc: PlaceLocation) => void;
  chartStyle: 'north' | 'south' | 'east' | 'west' | '3d';
  setChartStyle: (s: 'north' | 'south' | 'east' | 'west' | '3d') => void;
  divisionalChart: 'D1' | 'D9';
  setDivisionalChart: (d: 'D1' | 'D9') => void;
  ascSign: string;
  ascDegree: number;
  moonSign?: string;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  /** Rendered inside the phone bottom sheet: drops the card chrome & duplicate hero (profile pill already shows it). */
  sheetMode?: boolean;
  /** New user on the phone: date / time / place not picked yet (shown blank, sums hidden). */
  missing?: { date: boolean; time: boolean; place: boolean };
}

function compressPortraitFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = Math.max(0, ((img.naturalWidth || img.width) - side) / 2);
        const sy = Math.max(0, ((img.naturalHeight || img.height) - side) * 0.28); // bias slightly toward upper face
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#070d1f';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

const RASHI_SPECS: Record<string, {
  glyph: string;
  or: string;
  hi: string;
  en: string;
  element: 'Agni' | 'Prithvi' | 'Vayu' | 'Jala';
  elementColor: string;
  glowBg: string;
  lord: PlanetName;
}> = {
  Mesha:     { glyph: '♈\uFE0E', or: 'ମେଷ', hi: 'मेष', en: 'Aries', element: 'Agni', elementColor: '#f97316', glowBg: 'from-dj-accent-2/30 via-dj-bad/20 to-dj-accent/30', lord: 'Mangala' },
  Vrishabha: { glyph: '♉\uFE0E', or: 'ବୃଷ', hi: 'वृषभ', en: 'Taurus', element: 'Prithvi', elementColor: '#10b981', glowBg: 'from-dj-good/30 via-dj-good/20 to-dj-good/30', lord: 'Shukra' },
  Mithuna:   { glyph: '♊\uFE0E', or: 'ମିଥୁନ', hi: 'मिथुन', en: 'Gemini', element: 'Vayu', elementColor: '#06b6d4', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Budha' },
  Karka:     { glyph: '♋\uFE0E', or: 'କର୍କଟ', hi: 'कर्क', en: 'Cancer', element: 'Jala', elementColor: '#3b82f6', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Chandra' },
  Simha:     { glyph: '♌\uFE0E', or: 'ସିଂହ', hi: 'सिंह', en: 'Leo', element: 'Agni', elementColor: '#f59e0b', glowBg: 'from-dj-accent/30 via-dj-accent-2/20 to-dj-accent/30', lord: 'Surya' },
  Kanya:     { glyph: '♍\uFE0E', or: 'କନ୍ୟା', hi: 'कन्या', en: 'Virgo', element: 'Prithvi', elementColor: '#059669', glowBg: 'from-dj-good/30 via-dj-good/20 to-dj-good/30', lord: 'Budha' },
  Tula:      { glyph: '♎\uFE0E', or: 'ତୁଳା', hi: 'तुला', en: 'Libra', element: 'Vayu', elementColor: '#0ea5e9', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Shukra' },
  Vrischika: { glyph: '♏\uFE0E', or: 'ବିଛା', hi: 'वृश्चिक', en: 'Scorpio', element: 'Jala', elementColor: '#818cf8', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Mangala' },
  Dhanu:     { glyph: '♐\uFE0E', or: 'ଧନୁ', hi: 'धनु', en: 'Sagittarius', element: 'Agni', elementColor: '#ea580c', glowBg: 'from-dj-accent-2/30 via-dj-accent/20 to-dj-bad/30', lord: 'Guru' },
  Makara:    { glyph: '♑\uFE0E', or: 'ମକର', hi: 'मकर', en: 'Capricorn', element: 'Prithvi', elementColor: '#14b8a6', glowBg: 'from-dj-good/30 via-dj-good/20 to-dj-info/30', lord: 'Shani' },
  Kumbha:    { glyph: '♒\uFE0E', or: 'କୁମ୍ଭ', hi: 'कुम्भ', en: 'Aquarius', element: 'Vayu', elementColor: '#38bdf8', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Shani' },
  Meena:     { glyph: '♓\uFE0E', or: 'ମୀନ', hi: 'मीन', en: 'Pisces', element: 'Jala', elementColor: '#8b5cf6', glowBg: 'from-dj-info/30 via-dj-info/20 to-dj-info/30', lord: 'Guru' },
};

const VARA_INFO = [
  { or: 'ରବିବାର (ସୂର୍ଯ୍ୟ)', hi: 'रविवार (सूर्य)', en: 'Sunday (Sun)' },
  { or: 'ସୋମବାର (ଚନ୍ଦ୍ର)', hi: 'सोमवार (चन्द्र)', en: 'Monday (Moon)' },
  { or: 'ମଙ୍ଗଳବାର (ମଙ୍ଗଳ)', hi: 'मंगलवार (मंगल)', en: 'Tuesday (Mars)' },
  { or: 'ବୁଧବାର (ବୁଧ)', hi: 'बुधवार (बुध)', en: 'Wednesday (Mercury)' },
  { or: 'ଗୁରୁବାର (ଗୁରୁ)', hi: 'गुरुवार (गुरु)', en: 'Thursday (Jupiter)' },
  { or: 'ଶୁକ୍ରବାର (ଶୁକ୍ର)', hi: 'शुक्रवार (शुक्र)', en: 'Friday (Venus)' },
  { or: 'ଶନିବାର (ଶନି)', hi: 'शनिवार (शनि)', en: 'Saturday (Saturn)' },
];

export const JatakaInputForm: React.FC<Props> = ({
  nativeName, setNativeName,
  nativePhotoUrl = '', setNativePhotoUrl,
  gender, setGender,
  birthDateStr, setBirthDateStr,
  birthTimeStr, setBirthTimeStr,
  selectedLocation, onSelectLocation,
  chartStyle: _chartStyle, setChartStyle: _setChartStyle,
  divisionalChart, setDivisionalChart,
  ascSign, ascDegree,
  moonSign,
  mobileOpen,
  onMobileOpenChange,
  sheetMode = false,
  missing,
}) => {
  const needDate = Boolean(missing?.date);
  const needTime = Boolean(missing?.time);
  const needPlace = Boolean(missing?.place);
  const { t, formatNumber, tRashi, language } = useI18n();
  const dateInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const mobileFormOpen = mobileOpen ?? internalMobileOpen;
  const setMobileFormOpen = (val: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof val === 'function' ? val(mobileFormOpen) : val;
    if (onMobileOpenChange) onMobileOpenChange(next);
    else setInternalMobileOpen(next);
  };
  const [isListeningName, setIsListeningName] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState('');
  // "Time not known": the chart is made for 12 noon and a note says what that changes.
  const [timeUnknown, setTimeUnknown] = useState(false);
  const prevLangRef = useRef(language);

  useEffect(() => {
    if (prevLangRef.current !== language) {
      prevLangRef.current = language;
      if (nativeName.trim()) {
        const converted = cleanAndConvertSpokenName(nativeName, language);
        if (converted && converted !== nativeName) {
          setNativeName(converted, { fromLangSync: true });
        }
      }
    }
  }, [language, nativeName, setNativeName]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const trilingualName = useMemo(() => transliterateName(nativeName), [nativeName]);

  const timeTokens = (needTime ? '00:00:00' : birthTimeStr).split(':').map(n => Number(n));
  const hours = Number.isFinite(timeTokens[0]) && timeTokens[0] >= 0 && timeTokens[0] <= 23 ? Math.trunc(timeTokens[0]) : 6;
  const minutes = Number.isFinite(timeTokens[1]) && timeTokens[1] >= 0 && timeTokens[1] <= 59 ? Math.trunc(timeTokens[1]) : 30;
  const seconds = Number.isFinite(timeTokens[2]) && timeTokens[2] >= 0 && timeTokens[2] <= 59 ? Math.trunc(timeTokens[2]) : 0;
  const isPM = hours >= 12;
  const hour12 = hours % 12 || 12;
  const birthMins = hours * 60 + minutes + seconds / 60;

  const handleTimeChange = (newH12: number, newM: number, newS: number, newIsPM: boolean) => {
    let finalH24 = newH12 % 12;
    if (newIsPM) finalH24 += 12;
    const hStr = finalH24.toString().padStart(2, '0');
    const mStr = newM.toString().padStart(2, '0');
    const sStr = newS.toString().padStart(2, '0');
    setTimeUnknown(false);
    setBirthTimeStr(`${hStr}:${mStr}:${sStr}`);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !setNativePhotoUrl) return;
    if (!file.type.startsWith('image/')) return;
    try {
      const dataUrl = await compressPortraitFile(file);
      setNativePhotoUrl(dataUrl);
    } catch {
      /* ignore corrupt file */
    }
  };

  const handleToggleVoiceName = () => {
    toggleVoiceNameRecognition({
      language,
      isListening: isListeningName,
      recognitionRef,
      onListeningChange: setIsListeningName,
      onNameCaptured: setNativeName,
      onFeedback: (msg, autoClearMs) => {
        setVoiceFeedback(msg);
        if (autoClearMs) {
          setTimeout(() => setVoiceFeedback(''), autoClearMs);
        }
      },
    });
  };

  const solarInfo = useMemo(() => {
    const tz = resolveBirthTzOffset(selectedLocation, birthDateStr, birthTimeStr);
    const birthInstant = parseDateTimeWithTimezone(birthDateStr, birthTimeStr, tz);
    return getLocalSolarDayInfo(
      birthInstant,
      selectedLocation.latitude,
      selectedLocation.longitude,
      tz
    );
  }, [birthDateStr, birthTimeStr, selectedLocation.latitude, selectedLocation.longitude, selectedLocation.timezone, selectedLocation.tzName, selectedLocation.birthClock]);

  const currentVara = VARA_INFO[solarInfo.vedicWeekday] || VARA_INFO[0];

  const formatSolarTime = (minsFromMidnight: number) => {
    const total = ((Math.round(minsFromMidnight) % 1440) + 1440) % 1440;
    const h24 = Math.floor(total / 60);
    const m = total % 60;
    const pm = h24 >= 12;
    const h12 = h24 % 12 || 12;
    const suffix = pm
      ? language === 'or'
        ? 'ଅପରାହ୍ନ'
        : language === 'hi'
        ? 'सायं'
        : 'PM'
      : language === 'or'
      ? 'ପୂର୍ବାହ୍ନ'
      : language === 'hi'
      ? 'प्रातः'
      : 'AM';
    return `${formatNumber(String(h12).padStart(2, '0'))}:${formatNumber(String(m).padStart(2, '0'))} ${suffix}`;
  };

  // Compute exact 0..1 progress along solar day/night arc for the live horizon orb
  const arcT = useMemo(() => {
    const sr = solarInfo.sunriseMinutes;
    const ss = solarInfo.sunsetMinutes;
    if (solarInfo.isDayBirth) {
      return Math.max(0.05, Math.min(0.95, (birthMins - sr) / Math.max(1, ss - sr)));
    }
    const nightLen = 1440 - (ss - sr);
    const sinceSunset = birthMins >= ss ? birthMins - ss : 1440 - ss + birthMins;
    return Math.max(0.05, Math.min(0.95, sinceSunset / Math.max(1, nightLen)));
  }, [birthMins, solarInfo.sunriseMinutes, solarInfo.sunsetMinutes, solarInfo.isDayBirth]);

  // Quadratic Bezier point P0=(16,52), P1=(110,-6), P2=(204,52)
  const orbX = (1 - arcT) * (1 - arcT) * 16 + 2 * (1 - arcT) * arcT * 110 + arcT * arcT * 204;
  const orbY = (1 - arcT) * (1 - arcT) * 52 + 2 * (1 - arcT) * arcT * -6 + arcT * arcT * 52;

  const primaryRashiKey = moonSign || ascSign;
  const rashiSpec = RASHI_SPECS[primaryRashiKey] || RASHI_SPECS.Mesha;
  const lagnaSpec = RASHI_SPECS[ascSign] || RASHI_SPECS.Mesha;
  const lang = language as JatakaLang;
  const localizedPrimaryRashi = language === 'or' ? rashiSpec.or : language === 'hi' ? rashiSpec.hi : rashiSpec.en;
  const localizedLagnaSign = language === 'or' ? lagnaSpec.or : language === 'hi' ? lagnaSpec.hi : lagnaSpec.en;
  const localizedElement = ELEMENT_TRILINGUAL[lagnaSpec.element][lang];
  const localizedLord = getLocalizedPlanet(lagnaSpec.lord, lang);
  const sameRashiAndLagna = !moonSign || moonSign === ascSign;
  const ascSignDMS = formatSignDMS(ascDegree, false, formatNumber);

  // Clean 100% script-pure localized date label (zero English "Aug" mixing in Odia/Hindi!)
  const localizedBirthDateLabel = useMemo(() => {
    const MONTHS: Record<'or' | 'hi' | 'en', string[]> = {
      or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'],
      hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'],
      en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    };
    const [y, m, d] = birthDateStr.split('-').map(Number);
    if (!y || !m || !d || m < 1 || m > 12) return birthDateStr;
    const mName = MONTHS[language]?.[m - 1] || MONTHS.en[m - 1];
    return `${formatNumber(String(d).padStart(2, '0'))} ${mName} ${formatNumber(y)}`;
  }, [birthDateStr, language, formatNumber]);

  const activePlaceWithState = useMemo(() => {
    const rawSt = selectedLocation.state?.en;
    const stEn =
      rawSt && rawSt !== 'India' && rawSt !== 'Custom' && rawSt !== 'GPS Anchor'
        ? rawSt
        : inferStateFromLocation({
            id: selectedLocation.id,
            nameEn: selectedLocation.name.en,
            lat: selectedLocation.latitude,
            lon: selectedLocation.longitude,
          });
    const stObj = getStateTrilingualName(stEn);
    return formatCityWithState(selectedLocation.name[language], stObj[language]);
  }, [selectedLocation, language]);

  const heroDisplayName = useMemo(() => {
    const trimmed = nativeName.trim();
    if (!trimmed) {
      return language === 'or'
        ? 'ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ'
        : language === 'hi'
        ? 'आपकी जन्म कुण्डली'
        : 'Your Birth Horoscope';
    }
    return getLocalizedNativeName(trimmed, language) || trimmed;
  }, [nativeName, language]);

  return (
    <div
      data-testid={sheetMode ? 'jataka-input-form-sheet' : undefined}
      className={
        sheetMode
          ? 'relative space-y-3.5'
          : 'relative rounded-3xl border border-dj-accent/35 bg-gradient-to-br from-dj-surface via-dj-surface to-dj-surface p-3.5 sm:p-5 shadow-lg space-y-4'
      }
    >
      {/* Crisp Gold Crown Accent Line (Zero overflow-hidden so location dropdown never clips!) */}
      {!sheetMode && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] rounded-t-3xl bg-gradient-to-r from-transparent via-dj-accent/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-dj-accent/25 to-transparent" />
        </>
      )}

      {/* ===== 1. ROYAL 3D JYOTISHA CREST HERO & CONTROL DOCK ===== (kept mounted but hidden in the phone sheet so the photo <input> still works) */}
      <div className={`relative z-10 flex-col gap-3 border-b border-dj-accent/15 pb-3.5 ${sheetMode ? 'hidden' : 'flex'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: Photorealistic 3D 24K Gold Jyotisha Crest Medallion (or Native Portrait Photo!) + Native Title */}
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            {setNativePhotoUrl && (
              <input
                ref={photoInputRef}
                data-testid="jataka-photo-file-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoFileChange}
                className="hidden"
              />
            )}
            <div
              onClick={() => setNativePhotoUrl && photoInputRef.current?.click()}
              title={
                setNativePhotoUrl
                  ? language === 'or'
                    ? 'ଜାତକଙ୍କ ଫଟୋ ଯୋଡ଼ନ୍ତୁ / ବଦଳାନ୍ତୁ'
                    : language === 'hi'
                    ? 'जातक का फोटो जोड़ें / बदलें'
                    : 'Add or change native photo'
                  : undefined
              }
              className={`relative w-[64px] h-[64px] sm:w-[92px] sm:h-[92px] shrink-0 group ${
                setNativePhotoUrl ? 'cursor-pointer' : ''
              }`}
            >
              {/* Outer Sculpted 24K Gold Bezel */}
              <div className="w-full h-full rounded-full p-[3px] bg-gradient-to-br from-dj-accent via-dj-accent to-dj-accent shadow-lg">
                <div className="w-full h-full rounded-full overflow-hidden bg-dj-surface ring-1 ring-inset ring-dj-accent/40">
                  {nativePhotoUrl ? (
                    <img
                      data-testid="jataka-medallion-native-photo"
                      src={nativePhotoUrl}
                      alt={heroDisplayName}
                      width={92}
                      height={92}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.06]"
                    />
                  ) : (
                    <img
                      src="/textures/jataka_royal_seal.jpg"
                      alt={localizedPrimaryRashi}
                      width={92}
                      height={92}
                      loading="eager"
                      decoding="sync"
                      className="w-full h-full object-cover scale-[1.04] transition-transform duration-300 group-hover:scale-[1.09]"
                    />
                  )}
                </div>
              </div>
              {/* Quick Camera Pill at Top-Left Rim when photo upload is enabled */}
              {setNativePhotoUrl && (
                <span className="absolute -top-1 -left-1 w-6 h-6 rounded-full bg-dj-accent text-dj-on-accent border-2 border-dj-line shadow flex items-center justify-center">
                  <Camera className="w-3 h-3" />
                </span>
              )}
              {/* Sculpted Metallic Rashi Coin Inset at Bottom-Right Rim */}
              <div
                title={`${localizedPrimaryRashi} (${localizedLagnaSign})`}
                className="absolute -bottom-1 -right-1 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-dj-surface border-2 border-dj-accent shadow-lg flex items-center justify-center"
              >
                <RashiEmblem sign={primaryRashiKey} size={24} variant="cosmic" />
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-dj-accent/15 border border-dj-accent/35 text-[0.6875rem] sm:text-[0.6875rem] font-bold tracking-wide text-dj-accent">
                <Sparkles className="w-3 h-3 shrink-0 text-dj-accent" />
                <span>
                  {language === 'or'
                    ? 'ପ୍ରାମାଣିକ ପରାଶରୀ ସିଦ୍ଧାନ୍ତ କୁଣ୍ଡଳୀ ଷ୍ଟୁଡିଓ'
                    : language === 'hi'
                    ? 'प्रामाणिक पाराशरी सिद्धान्त कुण्डली स्टूडियो'
                    : 'Authentic Parashari Sidereal Studio'}
                </span>
              </div>

              <h2 className="text-lg sm:text-[1.75rem] font-extrabold font-sans tracking-tight text-dj-text leading-tight break-words">
                <span className="bg-gradient-to-r from-dj-accent via-dj-accent to-dj-accent bg-clip-text text-transparent">
                  {heroDisplayName}
                </span>{' '}
                {nativeName.trim().length > 0 && (
                  <span className="text-dj-muted font-semibold text-xs sm:text-lg whitespace-nowrap">
                    • {language === 'or' ? 'ବୈଦିକ ଜନ୍ମ କୁଣ୍ଡଳୀ' : language === 'hi' ? 'वैदिक जन्म कुण्डली' : 'Vedic Birth Chart'}
                  </span>
                )}
              </h2>

              {/* Compact Birth Summary Line (Always visible on mobile even when form is collapsed!) */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.6875rem] text-dj-accent/95 font-semibold">
                <span>📅 {localizedBirthDateLabel}</span>
                <span className="text-dj-muted">•</span>
                <span>
                  🕒 {formatNumber(String(hour12).padStart(2, '0'))}:{formatNumber(String(minutes).padStart(2, '0'))}:{formatNumber(String(seconds).padStart(2, '0'))}{' '}
                  {isPM
                    ? (language === 'or' ? 'ଅପରାହ୍ନ' : language === 'hi' ? 'अपराह्न' : 'PM')
                    : (language === 'or' ? 'ପୂର୍ବାହ୍ନ' : language === 'hi' ? 'पूर्वाह्न' : 'AM')}
                </span>
                <span className="text-dj-muted">•</span>
                <span className="inline-flex items-center gap-1 text-dj-text">
                  <Globe className="w-3 h-3 text-dj-accent shrink-0" />
                  <span>{activePlaceWithState}</span>
                </span>
              </div>

              {/* Unified High-Contrast Telemetry Strip (Sign-Relative DMS) */}
              <div className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] sm:text-xs text-dj-text pt-0.5">
                {!sameRashiAndLagna && (
                  <span className="inline-flex items-center gap-1 bg-dj-info/10 border border-dj-info/40 text-dj-info px-2 py-0.5 rounded-lg font-bold">
                    <RashiEmblem sign={primaryRashiKey} size={14} variant="cosmic" />
                    <span>{language === 'or' ? 'ରାଶି' : language === 'hi' ? 'राशि' : 'Moon'}: {tRashi(primaryRashiKey as any)}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 bg-dj-accent/10 border border-dj-accent/45 text-dj-accent px-2 py-0.5 rounded-lg font-bold">
                  <RashiEmblem sign={ascSign} size={14} variant="cosmic" />
                  <span>{t('ascendant')}: {tRashi(ascSign)} ({ascSignDMS})</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 bg-dj-surface-2/90 border border-dj-line/80 px-2.5 py-0.5 rounded-lg text-dj-text font-medium">
                  {localizedElement} • {localizedLord}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Mobile Done/Edit Button + Quick D1/D9 Toggle */}
          <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0">
            <button
              type="button"
              data-testid="jataka-mobile-edit-toggle"
              onClick={() => setMobileFormOpen(v => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent text-xs font-black shadow-md active:scale-95 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {mobileFormOpen
                  ? (language === 'or' ? 'କୁଣ୍ଡଳୀ ଦେଖନ୍ତୁ' : language === 'hi' ? 'कुण्डली देखें' : 'Done')
                  : (language === 'or' ? 'ଜନ୍ମ ବିବରଣୀ ବଦଳାନ୍ତୁ' : language === 'hi' ? 'जन्म विवरण बदलें' : 'Edit Birth Details')}
              </span>
              {mobileFormOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <div className="flex items-center bg-dj-surface border border-dj-accent/25 p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setDivisionalChart('D1')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs rounded-lg font-extrabold transition-colors cursor-pointer ${
                  divisionalChart === 'D1'
                    ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-sm'
                    : 'text-dj-muted hover:text-dj-text'
                }`}
              >
                {language === 'or' ? 'ଲଗ୍ନ (D1)' : language === 'hi' ? 'लग्न (D1)' : 'Lagna (D1)'}
              </button>
              <button
                type="button"
                onClick={() => setDivisionalChart('D9')}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs rounded-lg font-extrabold transition-colors cursor-pointer ${
                  divisionalChart === 'D9'
                    ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent shadow-sm'
                    : 'text-dj-muted hover:text-dj-text'
                }`}
              >
                {language === 'or' ? 'ନବାଂଶ (D9)' : language === 'hi' ? 'नवांश (D9)' : 'Navamsha (D9)'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===== 2 & 3. COLLAPSIBLE ON MOBILE (<1024px), OPEN ON DESKTOP ===== */}
      <div className={`${mobileFormOpen || typeof mobileOpen === 'undefined' ? 'block' : 'hidden lg:block'} space-y-3.5`}>
      {missing && (
        <p data-testid="jataka-form-intro" className="text-[0.8125rem] leading-relaxed text-dj-muted px-0.5">
          {language === 'or'
            ? 'କୁଣ୍ଡଳୀ ପାଇଁ ତିନୋଟି କଥା ଦରକାର: ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନ। ନାମ ଇଚ୍ଛା ଅନୁସାରେ।'
            : language === 'hi'
            ? 'कुण्डली के लिए तीन बातें चाहिए: जन्म तिथि, समय और स्थान। नाम चाहें तो लिखें।'
            : 'A Kundali needs three things: birth date, time and place. The name is optional.'}
        </p>
      )}
      {/* ===== 2. CRISP 3-COLUMN BENTO INPUT CONSOLE (ZERO BLUR, PHONE-READY CONTRAST) ===== */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Bento Card 1: Name, Compact Trilingual Bar & Segmented Gender */}
        <div className="rounded-2xl border border-dj-line/75 bg-dj-surface hover:border-dj-accent/45 p-4 flex flex-col justify-between gap-3 transition-colors">
          <div>
            <label className="text-xs text-dj-text font-bold flex items-center justify-between gap-2 mb-2">
              <span className="flex items-center gap-1.5 text-dj-accent">
                <User className="w-3.5 h-3.5" />
                <span>{language === 'or' ? 'ଜାତକଙ୍କ ନାମ' : language === 'hi' ? 'जातक का नाम' : 'Native Name'}</span>
              </span>
              <span className="text-[0.6875rem] text-dj-muted font-medium bg-dj-surface-2/90 px-2 py-0.5 rounded-md">
                {language === 'or' ? 'ତ୍ରୈଭାଷିକ' : language === 'hi' ? 'त्रैभाषिक' : 'Trilingual'}
              </span>
            </label>
            <div className="relative flex items-center">
              <input
                data-testid="jataka-native-name-input"
                type="text"
                value={nativeName}
                maxLength={80}
                autoComplete="off"
                placeholder={
                  language === 'or'
                    ? 'ନାମ ଲେଖନ୍ତୁ ବା 🎤 କୁହନ୍ତୁ'
                    : language === 'hi'
                    ? 'नाम लिखें या 🎤 बोलें'
                    : 'Type or 🎤 speak name'
                }
                onChange={(e) => setNativeName(e.target.value.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 80))}
                onBlur={() => {
                  if (nativeName.trim()) {
                    const converted = cleanAndConvertSpokenName(nativeName, language);
                    if (converted && converted !== nativeName) {
                      setNativeName(converted);
                    }
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && nativeName.trim()) {
                    const converted = cleanAndConvertSpokenName(nativeName, language);
                    if (converted && converted !== nativeName) {
                      setNativeName(converted);
                    }
                  }
                }}
                className="w-full min-h-[40px] bg-dj-surface border border-dj-line focus:border-dj-accent rounded-xl pl-3.5 pr-11 py-2 text-sm text-dj-text font-bold placeholder-dj-muted focus:outline-none transition-colors"
              />
              <button
                type="button"
                data-testid="jataka-voice-name-btn"
                onClick={handleToggleVoiceName}
                title={
                  language === 'or'
                    ? 'ଯେକୌଣସି ଭାଷାରେ ନାମ କୁହନ୍ତୁ — ଓଡ଼ିଆରେ ଲେଖାଯିବ'
                    : language === 'hi'
                    ? 'किसी भी भाषा में नाम बोलें — हिंदी में लिखा जाएगा'
                    : 'Speak name in any language — writes in English'
                }
                className={`absolute right-1.5 p-1.5 rounded-lg border transition-all cursor-pointer ${
                  isListeningName
                    ? 'bg-dj-bad text-dj-on-accent border-dj-bad animate-pulse shadow-lg'
                    : 'bg-dj-accent/20 hover:bg-dj-accent text-dj-accent hover:text-dj-on-accent border-dj-accent/35'
                }`}
              >
                {isListeningName ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
            {voiceFeedback && (
              <div className="mt-1.5 text-[0.6875rem] font-bold text-dj-good bg-dj-good/10 border border-dj-good/30 rounded-lg px-2.5 py-1">
                {voiceFeedback}
              </div>
            )}
            {nativeName.trim().length > 0 && (
              <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-dj-surface border border-dj-line text-[0.6875rem] text-dj-text flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-dj-accent font-semibold">{getLocalizedNativeName(nativeName, language)}</span>
                {trilingualName.en && trilingualName.en !== getLocalizedNativeName(nativeName, language) && (
                  <>
                    <span className="text-dj-muted">•</span>
                    <span className="text-dj-muted">{trilingualName.en}</span>
                  </>
                )}
              </div>
            )}

            {/* Optional Native Portrait Photo Picker (Prints on A4 PDF & WhatsApp Status Card!) */}
            {setNativePhotoUrl && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-dj-surface border border-dj-accent/25 px-2.5 py-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  {nativePhotoUrl ? (
                    <img
                      src={nativePhotoUrl}
                      alt={heroDisplayName}
                      className="w-7 h-7 rounded-full object-cover border border-dj-accent shrink-0"
                    />
                  ) : (
                    <Camera className="w-4 h-4 text-dj-accent shrink-0" />
                  )}
                  <span className="text-[0.6875rem] text-dj-muted truncate">
                    {nativePhotoUrl
                      ? (language === 'or' ? 'ଫଟୋ ଯୋଡ଼ାଯାଇଛି (PDF/କାର୍ଡ)' : language === 'hi' ? 'फोटो जुड़ा है (PDF/कार्ड)' : 'Photo added (PDF/Card)')
                      : (language === 'or' ? 'ଜାତକଙ୍କ ଫଟୋ (PDF ଓ କାର୍ଡ)' : language === 'hi' ? 'जातक का फोटो (PDF व कार्ड)' : 'Native Photo (PDF/Card)')}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="jataka-photo-upload-btn"
                    onClick={() => photoInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-dj-accent/20 hover:bg-dj-accent text-dj-accent hover:text-dj-on-accent border border-dj-accent/40 text-[0.6875rem] font-extrabold transition-colors cursor-pointer"
                  >
                    {nativePhotoUrl
                      ? (language === 'or' ? 'ବଦଳାନ୍ତୁ' : language === 'hi' ? 'बदलें' : 'Change')
                      : (language === 'or' ? 'ଫଟୋ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'फोटो जोड़ें' : 'Add Photo')}
                  </button>
                  {nativePhotoUrl && (
                    <button
                      type="button"
                      data-testid="jataka-photo-remove-btn"
                      onClick={() => setNativePhotoUrl('')}
                      title={language === 'or' ? 'ଫଟୋ ହଟାନ୍ତୁ' : language === 'hi' ? 'फोटो हटाएँ' : 'Remove photo'}
                      className="p-1 rounded-lg bg-dj-bad/15 hover:bg-dj-bad/30 text-dj-bad border border-dj-bad/30 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Segmented Horizontal Gender Control */}
          <div>
            <span className="text-[0.6875rem] text-dj-muted font-semibold block mb-1.5">
              {language === 'or' ? 'ଲିଙ୍ଗ' : language === 'hi' ? 'लिंग' : 'Gender'}
            </span>
            <div className="grid grid-cols-3 p-1 rounded-xl bg-dj-surface border border-dj-line gap-1">
              {([['male', 'ପୁରୁଷ', 'पुरुष', 'Male'], ['female', 'ମହିଳା', 'स्त्री', 'Female'], ['other', 'ଅନ୍ୟ', 'अन्य', 'Other']] as const).map(([g, or, hi, en]) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    gender === g
                      ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-black shadow-sm'
                      : 'text-dj-muted hover:text-dj-text'
                  }`}
                >
                  {language === 'or' ? or : language === 'hi' ? hi : en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bento Card 2: Birth Date & Live Solar Horizon Arc SVG */}
        <div className="rounded-2xl border border-dj-line/75 bg-dj-surface hover:border-dj-accent/45 p-4 flex flex-col justify-between gap-2.5 transition-colors">
          <div>
            <label className="text-xs text-dj-text font-bold flex items-center justify-between gap-2 mb-2">
              <span className="flex items-center gap-1.5 text-dj-accent">
                <Calendar className="w-3.5 h-3.5" />
                <span>{language === 'or' ? 'ଜନ୍ମ ତାରିଖ' : language === 'hi' ? 'जन्म तिथि' : 'Birth Date'}</span>
              </span>
              {!needDate && (
                <span className="text-[0.6875rem] text-dj-accent font-bold bg-dj-accent/15 px-2 py-0.5 rounded-md border border-dj-accent/30">
                  {language === 'or' ? currentVara.or : language === 'hi' ? currentVara.hi : currentVara.en}
                </span>
              )}
            </label>

            <div className="relative flex items-center">
              <input
                ref={dateInputRef}
                type="date"
                min="1900-01-01"
                max="2150-12-31"
                data-testid="jataka-birth-date-input"
                value={needDate ? '' : birthDateStr}
                onChange={(e) => setBirthDateStr(e.target.value)}
                className="w-full min-h-[40px] bg-dj-surface border border-dj-line focus:border-dj-accent rounded-xl pl-3.5 pr-11 py-2 text-sm text-dj-text font-bold focus:outline-none cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  try { dateInputRef.current?.showPicker?.(); } catch { dateInputRef.current?.focus(); }
                }}
                title={language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ଖୋଲନ୍ତୁ' : language === 'hi' ? 'कैलेंडर खोलें' : 'Open Calendar'}
                className="absolute right-1.5 p-1.5 bg-dj-accent/20 hover:bg-dj-accent text-dj-accent hover:text-dj-on-accent rounded-lg transition-colors cursor-pointer border border-dj-accent/35"
              >
                <Calendar className="w-4 h-4" />
              </button>
            </div>
            <div className={`mt-1.5 text-[0.6875rem] font-semibold px-1 ${needDate ? 'text-dj-muted' : 'text-dj-accent/90'}`}>
              {needDate
                ? (language === 'or' ? 'ଦିନ, ମାସ ଓ ବର୍ଷ ବାଛନ୍ତୁ' : language === 'hi' ? 'दिन, महीना और वर्ष चुनें' : 'Pick the day, month and year')
                : localizedBirthDateLabel}
            </div>
          </div>

          {/* Live Astronomical Solar Horizon Arc Visualizer (needs the date and the place) */}
          {!needDate && !needPlace && (
          <div className="rounded-xl bg-dj-surface border border-dj-line px-3 py-2">
            <svg viewBox="0 0 220 58" className="w-full h-11 overflow-visible">
              <line x1="12" y1="52" x2="208" y2="52" style={{ stroke: 'rgb(var(--dj-line))' }} strokeWidth="1.2" strokeDasharray="3 3" />
              <path
                d="M 16 52 Q 110 -6 204 52"
                fill="none"
                style={{ stroke: solarInfo.isDayBirth ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-info))' }}
                strokeWidth="2"
                strokeDasharray="4 2"
                opacity="0.85"
              />
              <circle cx="16" cy="52" r="3" style={{ fill: 'rgb(var(--dj-accent))' }} />
              <circle cx="204" cy="52" r="3" style={{ fill: 'rgb(var(--dj-accent-2))' }} />
              <circle cx={orbX} cy={orbY} r="7.5" style={{ fill: solarInfo.isDayBirth ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-info))' }} opacity="0.28" />
              <circle cx={orbX} cy={orbY} r="4.2" style={{ fill: solarInfo.isDayBirth ? 'rgb(var(--dj-accent))' : 'rgb(var(--dj-info))' }} />
            </svg>
            <div className="flex items-center justify-between text-[0.6875rem] pt-1 border-t border-dj-line">
              <span className="text-dj-accent font-semibold">
                {language === 'or' ? 'ସୂର୍ଯ୍ୟୋଦୟ' : language === 'hi' ? 'सूर्योदय' : 'Sunrise'}: {formatSolarTime(solarInfo.sunriseMinutes)}
              </span>
              <span className="text-dj-accent font-semibold">
                {language === 'or' ? 'ସୂର୍ଯ୍ୟାସ୍ତ' : language === 'hi' ? 'सूर्यास्त' : 'Sunset'}: {formatSolarTime(solarInfo.sunsetMinutes)}
              </span>
            </div>
          </div>
          )}
        </div>

        {/* Bento Card 3: Sidereal Chronometer & 4-Prahar Dial */}
        <div className="rounded-2xl border border-dj-line/75 bg-dj-surface hover:border-dj-accent/45 p-4 flex flex-col justify-between gap-3 transition-colors">
          <div>
            <label className="text-xs text-dj-text font-bold flex items-center justify-between gap-2 mb-2">
              <span className="flex items-center gap-1.5 text-dj-accent">
                <Clock className="w-3.5 h-3.5" />
                <span>{language === 'or' ? 'ସମୟ ଓ ଇଷ୍ଟକାଳ' : language === 'hi' ? 'समय व इष्टकाल' : 'Time & Ishtakala'}</span>
              </span>
              {!needTime && !needDate && !needPlace && (
              <span className="text-[0.6875rem] text-dj-accent font-mono font-bold bg-dj-accent/15 px-2 py-0.5 rounded-md border border-dj-accent/30">
                {language === 'or'
                  ? `${formatNumber(solarInfo.ghati)} ଘ ${formatNumber(solarInfo.pala)} ପ`
                  : language === 'hi'
                  ? `${formatNumber(solarInfo.ghati)} घ ${formatNumber(solarInfo.pala)} प`
                  : `${solarInfo.ghati}Gh ${solarInfo.pala}Pa`}
              </span>
              )}
            </label>

            <div className="flex min-w-0 items-center gap-1">
              <select
                aria-label={language === 'or' ? 'ଘଣ୍ଟା' : language === 'hi' ? 'घंटा' : 'Hour'}
                data-testid="jataka-birth-hour-select"
                value={needTime ? '' : hour12}
                onChange={(e) => handleTimeChange(Number(e.target.value), minutes, seconds, isPM)}
                className="min-h-[40px] min-w-0 bg-dj-surface border border-dj-line rounded-xl px-1.5 sm:px-2 py-2 text-xs sm:text-sm font-bold text-dj-text focus:outline-none focus:border-dj-accent cursor-pointer"
              >
                {needTime && <option value="" disabled className="bg-dj-surface text-dj-muted">--</option>}
                {Array.from({ length: 12 }, (_, i) => i + 1).map(h => (
                  <option key={h} value={h} className="bg-dj-surface text-dj-text">
                    {formatNumber(h.toString().padStart(2, '0'))}
                  </option>
                ))}
              </select>
              <span className="text-dj-accent font-black text-sm shrink-0">:</span>
              <select
                aria-label={language === 'or' ? 'ମିନିଟ୍' : language === 'hi' ? 'मिनट' : 'Minute'}
                data-testid="jataka-birth-minute-select"
                value={needTime ? '' : minutes}
                onChange={(e) => handleTimeChange(hour12, Number(e.target.value), seconds, isPM)}
                className="min-h-[40px] min-w-0 bg-dj-surface border border-dj-line rounded-xl px-1.5 sm:px-2 py-2 text-xs sm:text-sm font-bold text-dj-text focus:outline-none focus:border-dj-accent cursor-pointer"
              >
                {needTime && <option value="" disabled className="bg-dj-surface text-dj-muted">--</option>}
                {Array.from({ length: 60 }, (_, i) => i).map(m => (
                  <option key={m} value={m} className="bg-dj-surface text-dj-text">
                    {formatNumber(m.toString().padStart(2, '0'))}
                  </option>
                ))}
              </select>
              <span className="text-dj-accent font-black text-sm shrink-0">:</span>
              <select
                aria-label={language === 'or' ? 'ସେକେଣ୍ଡ' : language === 'hi' ? 'सेकंड' : 'Second'}
                data-testid="jataka-birth-second-select"
                value={needTime ? '' : seconds}
                onChange={(e) => handleTimeChange(hour12, minutes, Number(e.target.value), isPM)}
                title={language === 'or' ? 'ସେକେଣ୍ଡ (୦୦–୫୯)' : language === 'hi' ? 'सेकंड (००–५९)' : 'Seconds (00–59)'}
                className="min-h-[40px] min-w-0 bg-dj-surface border border-dj-accent/35 rounded-xl px-1.5 sm:px-2 py-2 text-xs sm:text-sm font-bold text-dj-accent focus:outline-none focus:border-dj-accent cursor-pointer"
              >
                {needTime && <option value="" disabled className="bg-dj-surface text-dj-muted">--</option>}
                {Array.from({ length: 60 }, (_, i) => i).map(s => (
                  <option key={s} value={s} className="bg-dj-surface text-dj-text">
                    {formatNumber(s.toString().padStart(2, '0'))}
                  </option>
                ))}
              </select>

              <div className="ml-auto flex shrink-0 rounded-xl overflow-hidden border border-dj-line bg-dj-surface min-h-[40px] min-w-[68px]">
                <button
                  type="button"
                  data-testid="jataka-birth-ampm-am"
                  onClick={() => handleTimeChange(hour12, minutes, seconds, false)}
                  title={language === 'or' ? 'ପୂର୍ବାହ୍ନ (AM • 00:00–11:59)' : language === 'hi' ? 'पूर्वाह्न (AM • 00:00–11:59)' : 'AM (00:00–11:59)'}
                  className={`flex-1 py-2 px-2 text-xs font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    !needTime && !isPM ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent' : 'text-dj-muted hover:text-dj-text'
                  }`}
                >
                  AM
                </button>
                <button
                  type="button"
                  data-testid="jataka-birth-ampm-pm"
                  onClick={() => handleTimeChange(hour12, minutes, seconds, true)}
                  title={language === 'or' ? 'ଅପରାହ୍ନ (PM • 12:00–23:59)' : language === 'hi' ? 'अपराह्न (PM • 12:00–23:59)' : 'PM (12:00–23:59)'}
                  className={`flex-1 py-2 px-2 text-xs font-black tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    !needTime && isPM ? 'bg-gradient-to-r from-dj-accent-2 to-dj-accent text-dj-on-accent' : 'text-dj-muted hover:text-dj-text'
                  }`}
                >
                  PM
                </button>
              </div>
            </div>
            {needTime ? (
              <div className="mt-1 text-[0.6875rem] font-semibold text-dj-muted px-0.5">
                (language === 'or' ? 'ଘଣ୍ଟା, ମିନିଟ୍ ଓ AM/PM ବାଛନ୍ତୁ' : language === 'hi' ? 'घंटा, मिनट और AM/PM चुनें' : 'Pick the hour, minute and AM/PM')
              </div>
            ) : (
            <div className="mt-1 flex items-center justify-between gap-1 text-[0.6875rem] font-semibold text-dj-accent/90 px-0.5">
              <span>
                {hours >= 0 && hours < 4
                  ? (language === 'or' ? 'ମଧ୍ୟରାତ୍ରି' : language === 'hi' ? 'मध्यरात्रि' : 'Midnight Hours')
                  : hours >= 4 && hours < 12
                  ? (language === 'or' ? 'ପ୍ରାତଃ / ପୂର୍ବାହ୍ନ' : language === 'hi' ? 'प्रातः / पूर्वाह्न' : 'Morning (AM)')
                  : hours >= 12 && hours < 17
                  ? (language === 'or' ? 'ମଧ୍ୟାହ୍ନ / ଅପରାହ୍ନ' : language === 'hi' ? 'मध्याह्न / अपराह्न' : 'Afternoon (PM)')
                  : hours >= 17 && hours < 20
                  ? (language === 'or' ? 'ସନ୍ଧ୍ୟା' : language === 'hi' ? 'संध्या' : 'Evening (PM)')
                  : (language === 'or' ? 'ରାତ୍ରି' : language === 'hi' ? 'रात्रि' : 'Night (PM)')}{' '}
                • {formatNumber(String(hours).padStart(2, '0'))}:{formatNumber(String(minutes).padStart(2, '0'))}:{formatNumber(String(seconds).padStart(2, '0'))} ({language === 'or' ? '୨୪ଘ' : language === 'hi' ? '२४घं' : '24h'})
              </span>
              <span className="text-[0.6875rem] text-dj-muted">
                {language === 'or' ? 'ଘ:ମି:ସେ' : language === 'hi' ? 'घं:मि:से' : 'HH:MM:SS'}
              </span>
            </div>
            )}
            {sheetMode && (
              <button
                type="button"
                data-testid="jataka-time-unknown-btn"
                aria-pressed={timeUnknown}
                onClick={() => {
                  setBirthTimeStr('12:00:00');
                  setTimeUnknown(true);
                }}
                className={`mt-2 min-h-[44px] w-full rounded-xl border px-3 text-[0.75rem] font-bold cursor-pointer active:scale-[0.98] ${
                  timeUnknown
                    ? 'bg-dj-accent/15 border-dj-accent/50 text-dj-accent'
                    : 'bg-dj-surface-2 border-dj-line text-dj-text'
                }`}
              >
                {(language === 'or' ? 'ଠିକ୍ ସମୟ ଜଣା ନାହିଁ?' : language === 'hi' ? 'सही समय पता नहीं?' : 'Exact time not known?')}
              </button>
            )}
            {timeUnknown && (
              <p data-testid="jataka-time-unknown-note" className="mt-1.5 text-[0.6875rem] leading-relaxed text-dj-muted px-0.5">
                {language === 'or'
                  ? 'କୁଣ୍ଡଳୀ ମଧ୍ୟାହ୍ନ ୧୨ଟାରେ ତିଆରି ହେବ। ଲଗ୍ନ, ଭାବ ଓ ଦଶା ଆରମ୍ଭ ଠିକ୍ ହେବ ନାହିଁ; ଅଧିକାଂଶ ଗ୍ରହଙ୍କ ରାଶି ଠିକ୍ ରହିବ। ସମୟ ଜାଣିଲେ ପରେ ବଦଳାନ୍ତୁ।'
                  : language === 'hi'
                  ? 'कुण्डली दोपहर १२ बजे की बनेगी। लग्न, भाव और दशा का आरम्भ सही नहीं होगा; ज़्यादातर ग्रहों की राशि सही रहेगी। समय पता चले तो बाद में बदल दें।'
                  : 'The Kundali is made for 12 noon. Lagna, houses and the dasha start will not be exact; most planet signs stay right. Change it once you know the time.'}
              </p>
            )}
          </div>

          {!needTime && !needDate && !needPlace && (
            <BirthClockChoice
              place={selectedLocation}
              dateStr={birthDateStr}
              timeStr={birthTimeStr}
              language={language}
              idPrefix="jataka"
              onPick={clock => onSelectLocation({ ...selectedLocation, birthClock: clock })}
            />
          )}

          {/* 4-Prahar Day/Night Visual Telemetry */}
          {!needTime && !needDate && !needPlace && (
          <div className="rounded-xl bg-dj-surface border border-dj-line p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[0.6875rem]">
              <span className="flex items-center gap-1.5 text-dj-text font-semibold">
                {solarInfo.isDayBirth ? <Sun className="w-3.5 h-3.5 text-dj-accent" /> : <Moon className="w-3.5 h-3.5 text-dj-info" />}
                {solarInfo.isDayBirth
                  ? (language === 'or' ? 'ଦିବା ଜନ୍ମ' : language === 'hi' ? 'दिवा जन्म' : 'Day Birth')
                  : (language === 'or' ? 'ରାତ୍ରି ଜନ୍ମ' : language === 'hi' ? 'रात्रि जन्म' : 'Night Birth')}
              </span>
              <span className="text-dj-accent font-bold">
                {language === 'or'
                  ? `${formatNumber(solarInfo.praharIndex)}ମ ପ୍ରହର`
                  : language === 'hi'
                  ? `${formatNumber(solarInfo.praharIndex)} प्रहर`
                  : `Prahar ${solarInfo.praharIndex}`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map(idx => (
                <div
                  key={idx}
                  className={`h-2 rounded-full transition-colors ${
                    idx <= solarInfo.praharIndex
                      ? idx === solarInfo.praharIndex
                        ? 'bg-gradient-to-r from-dj-accent to-dj-accent'
                        : 'bg-dj-accent/50'
                      : 'bg-dj-surface-2'
                  }`}
                />
              ))}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* ===== 3. SEAMLESS INTEGRATED BIRTHPLACE SEARCH ===== */}
      <LocationSearchBox
        selectedLocation={selectedLocation}
        onSelectLocation={onSelectLocation}
        embedded
        unconfirmed={needPlace}
      />
      </div>
    </div>
  );
};
