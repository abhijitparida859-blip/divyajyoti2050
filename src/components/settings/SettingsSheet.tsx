import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Box,
  Check,
  ChevronRight,
  CloudUpload,
  Crown,
  Info,
  Languages,
  LocateFixed,
  MapPin,
  Palette,
  Sparkles,
  Star,
  Type,
  UserRound,
  ZoomIn,
} from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { useCommerce } from '../../core/commerce/useCommerce';
import { CrashReportsSwitch } from './CrashReportsSwitch';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { THEMES, TEXT_SIZES, THREE_D_QUALITIES, useAppearance } from '../../core/ui/appearance';
import { requestAppTour } from '../../core/ui/appTour';
import { saveLensSetting, useLensOn } from '../../core/ui/zoomLens';
import { PAGE_TURN_SPEED_MAX, PAGE_TURN_SPEED_MIN, savePageTurn, usePageTurn } from '../../core/ui/pageTurn';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { NOTIFICATION_SOUND_TITLE, SacredBellRingtoneModal } from '../common/SacredBellRingtoneModal';
import { playQuickHeaderBellChime } from '../../core/audio/sacredRingtoneEngine';
import { BottomSheet } from '../ui/BottomSheet';
import { AboutAppSheet } from './AboutAppSheet';
import { BackupSheet } from './BackupSheet';
import { FeedbackSheet } from './FeedbackSheet';

type Tri = { or: string; hi: string; en: string };

export const LANGUAGE_OPTIONS: { id: Language; native: string }[] = [
  { id: 'hi', native: 'हिन्दी' },
  { id: 'or', native: 'ଓଡ଼ିଆ' },
  { id: 'en', native: 'English' },
];

export function cityLabel(loc: OdishaCityLocation | null, language: Language): string {
  if (!loc) return '';
  return language === 'or' ? loc.nameOr || loc.nameEn : language === 'hi' ? loc.nameHi || loc.nameEn : loc.nameEn;
}

const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <section className="rounded-2xl border border-dj-line bg-dj-surface p-4 space-y-3">
    <h3 className="flex items-center gap-2 text-base font-semibold">
      <span className="text-dj-accent">{icon}</span>
      {title}
    </h3>
    {children}
  </section>
);

const RowButton: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; testId?: string }> = ({
  icon,
  label,
  onClick,
  testId,
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    className="w-full flex items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-3 min-h-[3.5rem] text-left cursor-pointer hover:bg-dj-surface-2"
  >
    <span className="text-dj-accent shrink-0">{icon}</span>
    <span className="flex-1 text-base font-medium">{label}</span>
    <ChevronRight className="w-5 h-5 text-dj-muted shrink-0" />
  </button>
);

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({ open, onClose }) => {
  const { language, setLanguage } = useI18n();
  const commerce = useCommerce();
  const pageTurn = usePageTurn();
  const [appearance, setAppearance] = useAppearance();
  const lensOn = useLensOn();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  /** Picker opened from the GPS button starts finding the position right away. */
  const [pickerGps, setPickerGps] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => setLocation(getSavedUserLocation());
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (open) {
      setLocation(getSavedUserLocation());
    }
  }, [open]);

  const openPicker = (withGps: boolean) => {
    setPickerGps(withGps);
    setPickerOpen(true);
  };

  const { account } = commerce;
  const tier = entitlementService.getActiveTier();
  const displayName =
    account.isGuest && account.displayName === 'Guest'
      ? pick({ or: 'ଅତିଥି', hi: 'अतिथि', en: 'Guest' })
      : account.displayName;

  const chip = (active: boolean) =>
    `min-h-[3rem] rounded-xl border px-3 py-2 text-base cursor-pointer active:scale-[0.98] transition-colors ${
      active ? 'border-dj-accent bg-dj-accent/15 text-dj-text font-semibold' : 'border-dj-line bg-dj-bg text-dj-text hover:bg-dj-surface-2'
    }`;

  return (
    <>
      <BottomSheet
        open={open && !pickerOpen}
        onClose={onClose}
        title={pick({ or: 'ସେଟିଂସ୍', hi: 'सेटिंग्स', en: 'Settings' })}
        closeLabel={pick({ or: 'ବନ୍ଦ କରନ୍ତୁ', hi: 'बंद करें', en: 'Close' })}
        testId="dj-settings-sheet"
      >
        <div className="space-y-3">
          {/* Profile */}
          <section className="rounded-2xl border border-dj-line bg-dj-surface p-4 flex items-center gap-3">
            <span className="w-12 h-12 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center overflow-hidden shrink-0">
              {account.photoDataUrl ? (
                <img src={account.photoDataUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <UserRound className="w-6 h-6" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-base font-semibold truncate">{displayName}</div>
              <div className="text-sm text-dj-muted">
                {isAppAllFree()
                  ? pick({ or: 'ଏବେ ସବୁ ମାଗଣା', hi: 'अभी सब कुछ मुफ़्त', en: 'Everything is free for now' })
                  : tier === 'free' ? pick({ or: 'ମାଗଣା ପ୍ଲାନ୍', hi: 'फ्री प्लान', en: 'Free plan' }) : tier === 'pro' ? 'PRO' : 'Acharya PRO'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                entitlementService.openWelcomeModal();
              }}
              className="min-h-[2.75rem] px-3 rounded-xl border border-dj-line text-sm font-medium text-dj-accent cursor-pointer hover:bg-dj-surface-2"
            >
              {pick({ or: 'ବଦଳାନ୍ତୁ', hi: 'बदलें', en: 'Edit' })}
            </button>
          </section>

          {/* Language */}
          <Section icon={<Languages className="w-5 h-5" />} title={pick({ or: 'ଭାଷା', hi: 'भाषा', en: 'Language' })}>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-no-translit="true"
                  aria-pressed={language === opt.id}
                  onClick={() => setLanguage(opt.id)}
                  className={chip(language === opt.id)}
                >
                  {opt.native}
                </button>
              ))}
            </div>
          </Section>

          {/* Location */}
          <Section icon={<MapPin className="w-5 h-5" />} title={pick({ or: 'ମୋ ସହର', hi: 'मेरा शहर', en: 'My city' })}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-base">
                {location ? cityLabel(location, language) : pick({ or: 'ଚୟନ ହୋଇନାହିଁ', hi: 'चुना नहीं गया', en: 'Not chosen' })}
              </span>
              <button
                type="button"
                onClick={() => openPicker(false)}
                className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold cursor-pointer active:scale-95"
              >
                {pick({ or: 'ବଦଳାନ୍ତୁ', hi: 'बदलें', en: 'Change' })}
              </button>
            </div>
            <button
              type="button"
              data-testid="settings-gps-btn"
              onClick={() => openPicker(true)}
              className="w-full min-h-[3rem] rounded-xl border border-dj-line flex items-center justify-center gap-2 text-base cursor-pointer hover:bg-dj-surface-2"
            >
              <LocateFixed className="w-5 h-5 text-dj-accent" />
              {pick({ or: 'ମୋର ଏବେର ସ୍ଥାନ (GPS)', hi: 'मेरी अभी की जगह (GPS)', en: 'My current location (GPS)' })}
            </button>
          </Section>

          {/* Theme */}
          <Section icon={<Palette className="w-5 h-5" />} title={pick({ or: 'ରଙ୍ଗ', hi: 'रंग', en: 'Colour theme' })}>
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 sm:grid-cols-3 gap-2">
              {THEMES.map((th) => {
                const active = appearance.theme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setAppearance({ theme: th.id })}
                    className={`flex items-center gap-2 ${chip(active)}`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-8 h-8 rounded-full shrink-0 border border-black/10 flex items-center justify-center"
                      style={{ background: th.swatch.bg }}
                    >
                      <span className="w-3.5 h-3.5 rounded-full" style={{ background: th.swatch.accent }} />
                    </span>
                    <span className="flex-1 text-left text-sm leading-tight">{pick(th.label)}</span>
                    {active && <Check className="w-4 h-4 text-dj-accent shrink-0" />}
                  </button>
                );
              })}
            </div>
          </Section>

          {/* Text size */}
          <Section icon={<Type className="w-5 h-5" />} title={pick({ or: 'ଅକ୍ଷର ଆକାର', hi: 'अक्षर का आकार', en: 'Text size' })}>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEXT_SIZES.map((ts) => (
                <button
                  key={ts.id}
                  type="button"
                  aria-pressed={appearance.textSize === ts.id}
                  onClick={() => setAppearance({ textSize: ts.id })}
                  className={`flex flex-col items-center justify-center gap-0.5 ${chip(appearance.textSize === ts.id)}`}
                >
                  <span aria-hidden="true" style={{ fontSize: `${Math.round(18 * ts.scale)}px` }} className="font-semibold leading-none">
                    {language === 'or' ? 'ଅ' : language === 'hi' ? 'अ' : 'A'}
                  </span>
                  <span className="text-sm">{pick(ts.label)}</span>
                </button>
              ))}
            </div>
          </Section>

          {/* Zoom lens */}
          <button
            type="button"
            role="switch"
            aria-checked={lensOn}
            data-testid="settings-zoom-lens"
            onClick={() => saveLensSetting({ on: !lensOn })}
            className="flex w-full items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface p-4 text-left cursor-pointer"
          >
            <ZoomIn className="w-6 h-6 shrink-0 text-dj-accent" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block text-base font-semibold">{pick({ or: 'ଜୁମ୍ ଲେନ୍ସ', hi: 'ज़ूम लेंस', en: 'Zoom lens' })}</span>
              <span className="block text-sm leading-snug text-dj-muted">
                {pick({
                  or: 'ଯେଉଁଠି ବଡ଼ କରି ଦେଖିବାକୁ ଚାହାଁନ୍ତି, ସେଠାରେ ଆଙ୍ଗୁଠି ଦବାଇ ରଖନ୍ତୁ।',
                  hi: 'जहाँ बड़ा करके देखना हो, वहाँ उँगली दबाकर रखें।',
                  en: 'Press and hold where you want to see things larger.',
                })}
              </span>
            </span>
            <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${lensOn ? 'bg-dj-accent' : 'bg-dj-line'}`}>
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${lensOn ? 'left-6' : 'left-1'}`} />
            </span>
          </button>

          {/* Page turn (calendar months and every book) */}
          <Section icon={<BookOpen className="w-5 h-5" />} title={pick({ or: 'ପୃଷ୍ଠା ଓଲଟା', hi: 'पन्ना पलटना', en: 'Page turn' })}>
            <div className="grid grid-cols-2 gap-2">
              {(['curl', 'swing'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  data-testid={`settings-page-turn-${st}`}
                  aria-pressed={pageTurn.style === st}
                  onClick={() => savePageTurn({ style: st })}
                  className={`flex flex-col items-center justify-center ${chip(pageTurn.style === st)}`}
                >
                  <span className="text-base">
                    {st === 'curl'
                      ? pick({ or: 'କାଗଜ ମୋଡ଼', hi: 'कागज़ मुड़े', en: 'Paper curl' })
                      : pick({ or: 'ପୂରା ପୃଷ୍ଠା ଘୂରେ', hi: 'पूरा पन्ना घूमे', en: 'Whole page swings' })}
                  </span>
                </button>
              ))}
            </div>
            <label className="block">
              <span className="flex items-center justify-between text-sm text-dj-muted">
                <span>{pick({ or: 'ଗତି', hi: 'गति', en: 'Speed' })}</span>
                <span className="font-semibold text-dj-text">
                  {pageTurn.speed < 0.85
                    ? pick({ or: 'ଧୀରେ', hi: 'धीरे', en: 'Slow' })
                    : pageTurn.speed > 1.25
                    ? pick({ or: 'ଶୀଘ୍ର', hi: 'तेज़', en: 'Fast' })
                    : pick({ or: 'ସାଧାରଣ', hi: 'सामान्य', en: 'Normal' })}
                </span>
              </span>
              <input
                type="range"
                data-testid="settings-page-turn-speed"
                min={PAGE_TURN_SPEED_MIN}
                max={PAGE_TURN_SPEED_MAX}
                step={0.25}
                value={pageTurn.speed}
                onChange={(e) => savePageTurn({ speed: Number(e.target.value) })}
                className="mt-2 h-11 w-full cursor-pointer accent-[rgb(var(--dj-accent))]"
              />
            </label>
          </Section>

          {/* 3D quality */}
          <Section icon={<Box className="w-5 h-5" />} title={pick({ or: '3D ଗୁଣବତ୍ତା', hi: '3D क्वालिटी', en: '3D quality' })}>
            <div className="grid grid-cols-3 gap-2">
              {THREE_D_QUALITIES.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  aria-pressed={appearance.threeD === q.id}
                  onClick={() => setAppearance({ threeD: q.id })}
                  className={`flex flex-col items-center justify-center ${chip(appearance.threeD === q.id)}`}
                >
                  <span className="text-base">{pick(q.label)}</span>
                  <span className="text-xs text-dj-muted leading-tight text-center">{pick(q.hint)}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-dj-muted">
              {pick({
                or: 'ଫୋନ୍ ଗରମ ହେଲେ ବା ଅଟକିଲେ "ହାଲୁକା" ବାଛନ୍ତୁ।',
                hi: 'फ़ोन गरम हो या अटके तो "लाइट" चुनें।',
                en: 'Pick "Lite" if your phone heats up or lags.',
              })}
            </p>
          </Section>

          {/* Other */}
          <RowButton
            testId="settings-replay-tour"
            icon={<Sparkles className="w-6 h-6" />}
            label={pick({ or: 'ଆପ୍ ଗାଇଡ୍ ପୁଣି ଦେଖନ୍ତୁ', hi: 'ऐप गाइड दोबारा देखें', en: 'Show the app guide again' })}
            onClick={() => {
              onClose();
              requestAppTour();
            }}
          />
          <RowButton
            icon={<Bell className="w-6 h-6" />}
            label={pick(NOTIFICATION_SOUND_TITLE)}
            testId="settings-bell-btn"
            onClick={() => {
              playQuickHeaderBellChime();
              onClose();
              setBellOpen(true);
            }}
          />
          <RowButton
            icon={<Crown className="w-6 h-6" />}
            label={
              isAppAllFree()
                ? pick({ or: 'ମୋ ଆକାଉଣ୍ଟ', hi: 'मेरा खाता', en: 'My account' })
                : pick({ or: 'PRO ଓ ମୋ ଆକାଉଣ୍ଟ', hi: 'PRO व मेरा खाता', en: 'PRO and my account' })
            }
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: tier === 'free' && !isAppAllFree() ? 'plans' : 'vault' });
            }}
          />
          <RowButton
            icon={<CloudUpload className="w-6 h-6" />}
            label={pick({ or: 'ବ୍ୟାକଅପ୍ (Google Drive)', hi: 'बैकअप (Google Drive)', en: 'Backup (Google Drive)' })}
            testId="settings-backup-btn"
            onClick={() => {
              onClose();
              setBackupOpen(true);
            }}
          />
          <RowButton
            icon={<Star className="w-6 h-6" />}
            label={pick({ or: 'ମୂଲ୍ୟାଙ୍କନ ଓ ମତାମତ', hi: 'रेटिंग व सुझाव', en: 'Rate and feedback' })}
            testId="settings-feedback-btn"
            onClick={() => {
              onClose();
              setFeedbackOpen(true);
            }}
          />
          <CrashReportsSwitch language={language} />
          <RowButton
            icon={<Info className="w-6 h-6" />}
            testId="settings-about-btn"
            label={pick({ or: 'ଆପ୍ ବିଷୟରେ ଓ ସୂଚନା', hi: 'ऐप के बारे में व सूचना', en: 'About the app and notes' })}
            onClick={() => {
              onClose();
              setAboutOpen(true);
            }}
          />
        </div>
      </BottomSheet>

      <AllIndiaLocationPickerModal
        open={open && pickerOpen}
        onClose={() => setPickerOpen(false)}
        language={language}
        currentLocation={location || ODISHA_CITIES[0]}
        onSelectLocation={(loc) => {
          saveUserLocation(loc);
          setLocation(loc);
          setPickerOpen(false);
        }}
        startWithGps={pickerGps}
        mode="full"
      />

      <AboutAppSheet open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <BackupSheet open={backupOpen} onClose={() => setBackupOpen(false)} />
      <FeedbackSheet open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      <SacredBellRingtoneModal open={bellOpen} onClose={() => setBellOpen(false)} />
    </>
  );
};
