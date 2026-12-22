import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, ChevronRight, CloudDownload, List, LocateFixed, RotateCcw, Search } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  getRepresentativeLocationForState,
  getSavedUserLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, inferStateFromLocation, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { istInstantFromMinutes } from '../../core/astronomy/istTime';
import { entitlementService } from '../../core/commerce/entitlementService';
import { markFirstLaunchSetupDone } from '../../core/ui/firstLaunch';
import { clockMinutes, tithiName } from '../../core/ui/welcomeSplash';
import { LiveSky } from '../home/LiveSky';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { LANGUAGE_OPTIONS, cityLabel } from '../settings/SettingsSheet';
import { SunriseScene } from './SunriseScene';
import { BackupSheet } from '../settings/BackupSheet';
import { driveBackupReady } from '../../core/backup/googleDrive';

type Tri = { or: string; hi: string; en: string };

interface FirstLaunchSetupProps {
  open: boolean;
  onDone: () => void;
}

/** True when the phone's own clock zone is not India's (user abroad): Panchang times stay IST. */
export function isPhoneOutsideIndianTime(zone?: string): boolean {
  let tz = zone;
  if (tz == null) {
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      tz = '';
    }
  }
  if (!tz) return false;
  return tz !== 'Asia/Kolkata' && tz !== 'Asia/Calcutta';
}

const NO_FESTIVALS: readonly string[] = [];

/** First letter, greeting and colours of each language card. */
const LANGUAGE_FACE: Record<'or' | 'hi' | 'en', { letter: string; greet: string; from: string; to: string }> = {
  hi: { letter: 'अ', greet: 'नमस्ते', from: '#ffb562', to: '#f0644f' },
  or: { letter: 'ଅ', greet: 'ନମସ୍କାର', from: '#f58bb0', to: '#9a5cc6' },
  en: { letter: 'A', greet: 'Welcome', from: '#7fb8f2', to: '#4c6fd8' },
};

function hasChosenLanguage(): boolean {
  try {
    return localStorage.getItem('divyajyoti_lang') != null;
  } catch {
    return true;
  }
}

/** False while the welcome screen still lies over this page, so the page rises when it goes. */
function useWelcomeGone(open: boolean): boolean {
  const over = () => typeof window !== 'undefined' && Boolean(window.__djSplash && !window.__djSplash.gone);
  const [gone, setGone] = useState(() => !over());
  useEffect(() => {
    if (!open || gone) return;
    if (!over()) {
      setGone(true);
      return;
    }
    const done = () => setGone(true);
    window.addEventListener('dj-splash-gone', done);
    return () => window.removeEventListener('dj-splash-gone', done);
  }, [open, gone]);
  return gone;
}

/** Where the user is: the Sun on its small way, and the step in numbers. */
const StepSun: React.FC<{ step: 1 | 2; label: string }> = ({ step, label }) => {
  const a = step === 1 ? 128 : 62;
  const x = 32 + 26 * Math.cos((a * Math.PI) / 180);
  const y = 28 - 20 * Math.sin((a * Math.PI) / 180);
  return (
    <span className="flex items-end gap-1.5 text-sm font-semibold">
      <svg viewBox="0 0 64 34" className="w-14 h-8" aria-hidden="true">
        <path d="M6 28A26 20 0 0 1 58 28" fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="2" />
        <circle cx={x} cy={y} r="9" fill="#ffe9a0" opacity=".45" />
        <circle cx={x} cy={y} r="5" fill="#fff0ae" />
      </svg>
      {label}
    </span>
  );
};

/** Two calm steps on first launch, one morning: 1) language, 2) state / city. The Sun of the welcome
 *  screen climbs with each step, and the chosen place shows its own shrine. No ads, no sign-in. */
export const FirstLaunchSetup: React.FC<FirstLaunchSetupProps> = ({ open, onDone }) => {
  const { language, setLanguage, formatNumber, formatTime } = useI18n();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);
  const [step, setStep] = useState<1 | 2>(1);
  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  /** "Find again or change": the three ways are shown again, the chosen place is kept until then. */
  const [changing, setChanging] = useState(false);
  const [picked, setPicked] = useState(hasChosenLanguage);
  const [pickerOpen, setPickerOpen] = useState(false);
  /** The GPS button opens the picker already finding the position (user confirms the place). */
  const [pickerGps, setPickerGps] = useState(false);
  const [pickerAt, setPickerAt] = useState<'search' | 'states' | undefined>(undefined);
  /** A new phone: the backup of the old one brings place, language and everything saved. */
  const [restoreOpen, setRestoreOpen] = useState(false);
  const skyRoomRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const welcomeGone = useWelcomeGone(open);

  /** Today at the chosen place, from the app's own Panchang engine. */
  const today = useMemo(() => {
    if (!location) return null;
    try {
      const now = new Date();
      const p = calculatePanjika(now, location.lat, location.lon);
      const [y, m, d] = p.date.split('-').map(Number);
      const rise = clockMinutes(p.sunrise);
      const set = clockMinutes(p.sunset);
      if (rise == null || set == null) return null;
      // The picture shows a morning: a little after this place's sunrise
      return { p, rise, set, morning: rise + 30, at: istInstantFromMinutes({ year: y, month: m - 1, day: d }, rise + 30) };
    } catch {
      return null;
    }
  }, [location]);

  const view: 'language' | 'place' | 'found' = step === 1 ? 'language' : location && !changing ? 'found' : 'place';
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [view]);

  if (!open || typeof document === 'undefined') return null;

  const phoneOutsideIst = isPhoneOutsideIndianTime();

  const chooseLocation = (loc: OdishaCityLocation) => {
    setLocation(loc);
    setChanging(false);
  };

  const openPicker = (withGps: boolean, at?: 'search' | 'states') => {
    setPickerGps(withGps);
    setPickerAt(at);
    setPickerOpen(true);
  };

  const finish = (loc: OdishaCityLocation, guess = false) => {
    saveUserLocation(loc, { guess });
    markFirstLaunchSetupDone();
    entitlementService.updateUserProfile({ welcomeSeen: true });
    onDone();
  };

  // "Skip" still saves one city so every page shows the same place, marked as a stand-in: the
  // Panchang then keeps a small "your place is not set" card until the user picks one.
  const skipLocation = () => finish(getRepresentativeLocationForState(language === 'or' ? 'Odisha' : 'Delhi'), true);

  const back = () => {
    if (changing && location) setChanging(false);
    else setStep(1);
  };

  const primaryBtn =
    'dj-sunrise-cta w-full min-h-[3.5rem] rounded-2xl px-4 text-lg font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]';
  const wayBtn =
    'w-full min-h-[4.25rem] rounded-2xl border border-dj-line bg-dj-surface px-4 py-2.5 flex items-center gap-3.5 text-left cursor-pointer active:scale-[0.99] shadow-[0_4px_12px_rgba(138,90,122,.13)]';

  const istNote = phoneOutsideIst && (
    <p data-testid="first-launch-tz-note" className="mb-4 rounded-2xl border border-dj-info/50 bg-dj-info/10 px-4 py-3 text-sm leading-relaxed">
      {pick({
        or: 'ଆପଣଙ୍କ ଫୋନ୍‌ର ସମୟ ଭାରତୀୟ ସମୟ ନୁହେଁ। ସୂର୍ଯ୍ୟୋଦୟ ଓ ତିଥି ଆପଣ ବାଛିଥିବା ସ୍ଥାନରୁ ଗଣନା ହେବ, କିନ୍ତୁ ଘଡ଼ି ସମୟ ଭାରତୀୟ ସମୟ (IST) ରେ ଦେଖାଯିବ।',
        hi: 'आपके फ़ोन का समय भारत का नहीं है। सूर्योदय और तिथि आपकी चुनी जगह से बनेंगे, पर घड़ी का समय भारतीय समय (IST) में दिखेगा।',
        en: "Your phone is not on Indian time. Sunrise and tithi are worked out for the place you pick, but clock times are shown in Indian time (IST).",
      })}
    </p>
  );

  const facts = today && [
    { id: 'rise', tint: '#ff9a52', name: pick({ or: 'ସୂର୍ଯ୍ୟୋଦୟ', hi: 'सूर्योदय', en: 'Sunrise' }), value: formatTime(today.p.sunrise) },
    { id: 'set', tint: '#e8688a', name: pick({ or: 'ସୂର୍ଯ୍ୟାସ୍ତ', hi: 'सूर्यास्त', en: 'Sunset' }), value: formatTime(today.p.sunset) },
    { id: 'tithi', tint: '#7a7fd6', name: pick({ or: 'ଏବେର ତିଥି', hi: 'अभी की तिथि', en: 'Tithi now' }), value: tithiName(language, today.p.tithi.nameKey) },
  ];

  return createPortal(
    <div
      ref={scrollRef}
      data-testid="dj-first-launch-setup"
      data-view={view}
      className="dj-sunrise fixed inset-0 z-[10050] bg-[#ffe9e0] text-dj-text overflow-y-auto overflow-x-hidden print:hidden"
    >
      <div className="min-h-full flex flex-col">
        {/* The sky of this step; short phones give the room to the buttons */}
        <div
          className={`relative shrink-0 overflow-hidden ${view === 'found' ? 'h-[max(12rem,min(50vh,100vh-24rem,30rem))]' : 'h-[max(8.5rem,min(38vh,100vh-28.5rem,23rem))]'}`}
        >
          {view === 'found' && location && today ? (
            <LiveSky
              language={language}
              at={today.at}
              now={today.morning}
              sunrise={today.rise}
              sunset={today.set}
              latitude={location.lat}
              longitude={location.lon}
              stateEn={inferStateFromLocation(location)}
              festivalsEn={NO_FESTIVALS}
              sceneRef={skyRoomRef}
              paused={pickerOpen}
              shade={false}
            />
          ) : (
            <SunriseScene part={view === 'language' ? 'lang' : 'place'} />
          )}
          <div ref={skyRoomRef} className="absolute inset-x-0 bottom-6 top-[calc(3.25rem+env(safe-area-inset-top,0px))]" />
          <div
            className="absolute inset-x-0 top-0 flex items-center justify-between px-4 text-white [text-shadow:0_1px_4px_rgba(40,20,90,.7)]"
            style={{ paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))' }}
          >
            {step === 2 ? (
              <button
                type="button"
                onClick={back}
                aria-label={pick({ or: 'ପଛକୁ', hi: 'पीछे', en: 'Back' })}
                className="w-11 h-11 -ml-1 rounded-full flex items-center justify-center bg-[#3a2a6b]/30 cursor-pointer active:scale-95"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
            ) : (
              <span className="h-11" />
            )}
            <StepSun step={step} label={`${formatNumber(step)}/${formatNumber(2)}`} />
          </div>
        </div>

        {/* The page rises over the river in a soft curve */}
        <div key={`${view}-${welcomeGone}`} className={`relative -mt-8 flex-1 flex flex-col ${welcomeGone ? 'dj-sunrise-in' : 'opacity-0'}`}>
          <svg viewBox="0 0 390 34" preserveAspectRatio="none" aria-hidden="true" className="block w-full h-8 shrink-0 -mb-px">
            <path d="M0 34V30Q195 -26 390 30V34Z" fill="#fffaf1" />
            <path d="M0 30Q195 -26 390 30" fill="none" stroke="#ffc26a" strokeOpacity=".55" strokeWidth="2" />
          </svg>
          <div className="dj-sunrise-sheet flex-1 flex flex-col">
            <div
              className="w-full max-w-md mx-auto flex-1 flex flex-col px-5"
              style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
            >
              {view === 'language' && (
                <>
                  <div className="text-center mb-4">
                    <h1 className="text-[1.75rem] leading-tight font-bold">
                      {pick({ or: 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', hi: 'अपनी भाषा चुनें', en: 'Choose your language' })}
                    </h1>
                    <p className="mt-1 text-[0.9375rem] text-dj-muted" data-no-translit="true">
                      {picked
                        ? pick({ or: 'ପରେ ସେଟିଂସ୍‌ରୁ ବଦଳାଇ ପାରିବେ', hi: 'बाद में सेटिंग्स से बदल सकते हैं', en: 'You can change it later in Settings' })
                        : 'अपनी भाषा चुनें · ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ'}
                    </p>
                  </div>
                  <div className="space-y-3" role="radiogroup">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = language === opt.id;
                      const face = LANGUAGE_FACE[opt.id];
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          data-no-translit="true"
                          onClick={() => {
                            setLanguage(opt.id);
                            setPicked(true);
                          }}
                          className={`w-full min-h-[4.75rem] rounded-3xl border-2 px-4 flex items-center gap-4 text-left cursor-pointer transition-colors shadow-[0_5px_14px_rgba(138,90,122,.14)] ${
                            active ? 'border-[#f0704f] bg-gradient-to-r from-[#ffe3b8] to-[#ffdcd6]' : 'border-dj-line bg-dj-surface'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-[3.25rem] h-[3.25rem] shrink-0 rounded-full flex items-center justify-center text-2xl font-bold text-white"
                            style={{ background: `linear-gradient(135deg, ${face.from}, ${face.to})` }}
                          >
                            {face.letter}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-[1.375rem] leading-snug font-bold">{opt.native}</span>
                            <span className="block text-sm text-dj-muted">{face.greet}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center ${active ? 'bg-dj-accent text-white' : 'border-2 border-[#dcc3cb]'}`}
                          >
                            {active && <Check className="w-[1.125rem] h-[1.125rem]" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-auto pt-6">
                    <button type="button" data-testid="first-launch-next" className={primaryBtn} onClick={() => setStep(2)}>
                      {pick({ or: 'ଆଗକୁ', hi: 'आगे बढ़ें', en: 'Next' })}
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </>
              )}

              {view === 'place' && (
                <>
                  <div className="text-center mb-4">
                    <h1 className="text-[1.75rem] leading-tight font-bold">{pick({ or: 'ଆପଣଙ୍କ ସ୍ଥାନ', hi: 'आपकी जगह', en: 'Your place' })}</h1>
                    <p className="mt-1 text-[0.9375rem] leading-snug text-dj-muted">
                      {pick({
                        or: 'ସଠିକ୍ ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି ଓ ଆପଣଙ୍କ ରାଜ୍ୟର ପର୍ବ ପାଇଁ',
                        hi: 'सही सूर्योदय, तिथि और आपके राज्य के त्योहारों के लिए',
                        en: "For correct sunrise, tithi and your state's festivals",
                      })}
                    </p>
                  </div>
                  {istNote}
                  <div className="space-y-3">
                    <button
                      type="button"
                      data-testid="first-launch-gps-btn"
                      onClick={() => openPicker(true)}
                      className="dj-sunrise-cta w-full min-h-[5.25rem] rounded-3xl px-4 py-3 flex items-center gap-3.5 text-left cursor-pointer active:scale-[0.98]"
                    >
                      <span className="w-[3.25rem] h-[3.25rem] shrink-0 rounded-full bg-white/90 text-dj-accent flex items-center justify-center">
                        <LocateFixed className="w-7 h-7" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-xl leading-snug font-bold">
                          {pick({ or: 'ମୋର ଏବେର ସ୍ଥାନ', hi: 'मेरी अभी की जगह', en: 'Where I am now' })}
                        </span>
                        <span className="block text-sm leading-snug">
                          {pick({ or: 'ଫୋନ୍‌ର GPS ରୁ, ବିନା ଇଣ୍ଟରନେଟ୍‌ରେ ମଧ୍ୟ', hi: 'फ़ोन के GPS से, बिना इंटरनेट भी', en: 'From the phone GPS, works without internet' })}
                        </span>
                      </span>
                      <ChevronRight className="w-5 h-5 shrink-0" />
                    </button>
                    <button type="button" data-testid="first-launch-search-btn" onClick={() => openPicker(false, 'search')} className={wayBtn}>
                      <span className="w-10 h-10 shrink-0 rounded-full bg-[#4c6fd8]/15 text-[#3f5fc4] flex items-center justify-center">
                        <Search className="w-5 h-5" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[1.0625rem] leading-snug font-semibold">
                          {pick({ or: 'ସହର, ଗାଁ କିମ୍ବା PIN ଖୋଜନ୍ତୁ', hi: 'शहर, गाँव या पिनकोड खोजें', en: 'Search town, village or PIN' })}
                        </span>
                        <span className="block text-[0.8125rem] text-dj-muted">
                          {pick({ or: '୧.୬୫ ଲକ୍ଷ ଡାକଘର ଏହି ଫୋନ୍‌ରେ', hi: '१.६५ लाख डाकघर इसी फ़ोन में', en: '1.65 lakh post offices on this phone' })}
                        </span>
                      </span>
                      <ChevronRight className="w-5 h-5 shrink-0 text-dj-muted" />
                    </button>
                    <button type="button" data-testid="first-launch-state-btn" onClick={() => openPicker(false, 'states')} className={wayBtn}>
                      <span className="w-10 h-10 shrink-0 rounded-full bg-[#9a5cc6]/15 text-[#8646b4] flex items-center justify-center">
                        <List className="w-5 h-5" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[1.0625rem] leading-snug font-semibold">
                          {pick({ or: 'ରାଜ୍ୟରୁ ବାଛନ୍ତୁ', hi: 'राज्य से चुनें', en: 'Choose by state' })}
                        </span>
                        <span className="block text-[0.8125rem] text-dj-muted">
                          {pick({ or: 'ସବୁ ରାଜ୍ୟ, ଜିଲ୍ଲା ଓ ସହର', hi: 'सभी राज्य, ज़िले और शहर', en: 'All states, districts and towns' })}
                        </span>
                      </span>
                      <ChevronRight className="w-5 h-5 shrink-0 text-dj-muted" />
                    </button>
                  </div>
                  {!location && (
                    <div className="mt-auto pt-4 text-center">
                      <button
                        type="button"
                        data-testid="first-launch-skip"
                        onClick={skipLocation}
                        className="min-h-[3rem] px-6 rounded-2xl text-base font-semibold text-[#8a4a6c] underline decoration-[#8a4a6c]/40 underline-offset-4 cursor-pointer"
                      >
                        {pick({ or: 'ପରେ ବାଛିବି', hi: 'बाद में चुनूँगा', en: 'Choose later' })}
                      </button>
                      {driveBackupReady() && (
                        <button
                          type="button"
                          data-testid="first-launch-restore"
                          onClick={() => setRestoreOpen(true)}
                          className="mt-1 w-full min-h-[3rem] rounded-2xl text-base font-semibold text-[#8a4a6c] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <CloudDownload className="w-5 h-5 shrink-0" />
                          {pick({ or: 'ପୁରୁଣା ଫୋନର ବ୍ୟାକଅପ୍ ଫେରାନ୍ତୁ', hi: 'पुराने फ़ोन का बैकअप वापस लाएँ', en: 'Bring back my old backup' })}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {view === 'found' && location && (
                <>
                  <div className="text-center" data-testid="first-launch-found">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-dj-good/15 text-dj-good px-3 py-1 text-sm font-semibold">
                      <Check className="w-4 h-4" strokeWidth={3} />
                      {pick({ or: 'ମିଳିଗଲା', hi: 'मिल गई', en: 'Found' })}
                    </span>
                    <h1 className="mt-2 text-[1.625rem] leading-tight font-bold break-words">{cityLabel(location, language)}</h1>
                  </div>
                  {facts && (
                    <div className="mt-4 mb-4 grid grid-cols-3 gap-2" data-testid="first-launch-today">
                      {facts.map((f) => (
                        <div key={f.id} className="rounded-2xl border border-dj-line bg-dj-surface px-1.5 pt-2 pb-2.5 text-center">
                          <span aria-hidden="true" className="mx-auto block h-1 w-6 rounded-full" style={{ background: f.tint }} />
                          <span className="mt-1.5 block text-[0.8125rem] leading-snug text-dj-muted">{f.name}</span>
                          <span className="block text-[1.0625rem] leading-snug font-bold">{f.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {istNote}
                  <div className="mt-auto space-y-1">
                    <button type="button" data-testid="first-launch-start" className={primaryBtn} onClick={() => finish(location)}>
                      {pick({ or: 'ଆରମ୍ଭ କରନ୍ତୁ', hi: 'शुरू करें', en: 'Start' })}
                      <ArrowRight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      data-testid="first-launch-change"
                      onClick={() => setChanging(true)}
                      className="w-full min-h-[3rem] rounded-2xl text-base font-semibold text-[#8a4a6c] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {pick({ or: 'ପୁଣି ଖୋଜନ୍ତୁ କିମ୍ବା ବଦଳାନ୍ତୁ', hi: 'फिर से ढूँढें या बदलें', en: 'Find again or change' })}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <AllIndiaLocationPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        language={language}
        currentLocation={location || ODISHA_CITIES[0]}
        onSelectLocation={(loc) => {
          chooseLocation(loc);
          setPickerOpen(false);
        }}
        startWithGps={pickerGps}
        startAt={pickerAt}
        showCurrent={location != null}
        mode="full"
        skin="dj-sunrise"
      />
      <BackupSheet open={restoreOpen} onClose={() => setRestoreOpen(false)} restoreOnly zClass="z-[10060]" skin="dj-sunrise" />
    </div>,
    document.body
  );
};
