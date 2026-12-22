import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BookOpen,
  Box,
  Check,
  ChevronRight,
  CloudUpload,
  Crown,
  HandHeart,
  Info,
  Languages,
  LifeBuoy,
  LocateFixed,
  MapPin,
  Music,
  Palette,
  Search,
  Sparkles,
  Star,
  Sunrise,
  Type,
  UserRound,
  Users,
  X,
  ZoomIn,
} from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { isAppAllFree } from '../../core/commerce/freeForNow';
import { useCommerce } from '../../core/commerce/useCommerce';
import { APP_VERSION_NAME } from '../../core/appLinks';
import { lastBackupAt } from '../../core/backup/googleDrive';
import { crashReportsAvailable } from '../../core/crash/crashReports';
import { dateKey, localDigits, shortDate } from '../../core/daily/dailyCommon';
import { hasNativeReminders, morningTimeLabel } from '../../core/daily/dailyReminders';
import { openSupport, supportReady } from '../../core/support/support';
import { openTithiYaad } from '../../core/ui/dailyScreens';
import { useBackToClose } from '../../core/ui/useBackToClose';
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
import { TwinkleStars } from '../common/TwinkleStars';
import { playQuickHeaderBellChime } from '../../core/audio/sacredRingtoneEngine';
import { FamilyDatesSwitch, MorningNoteSwitch, useReminderSettings } from '../daily/ReminderSwitches';
import { ReminderPermissionCard } from '../daily/ReminderPermissionCard';
import { DetailScreen } from '../ui/DetailScreen';
import { AboutAppSheet } from './AboutAppSheet';
import { BackupSheet } from './BackupSheet';
import { DeleteDataCard } from './DeleteDataCard';
import { KeptOnPhone } from './KeptOnPhone';
import { FeedbackSheet } from './FeedbackSheet';
import { TraditionPicker } from './TraditionPicker';
import { SETTINGS_PAGES, searchSettings, type SettingId, type SettingsPageId, type Tri } from './settingsIndex';

export const LANGUAGE_OPTIONS: { id: Language; native: string }[] = [
  { id: 'hi', native: 'हिन्दी' },
  { id: 'or', native: 'ଓଡ଼ିଆ' },
  { id: 'en', native: 'English' },
];

export function cityLabel(loc: OdishaCityLocation | null, language: Language): string {
  if (!loc) return '';
  return language === 'or' ? loc.nameOr || loc.nameEn : language === 'hi' ? loc.nameHi || loc.nameEn : loc.nameEn;
}

/** One setting on its page; `data-setting` is what search scrolls to. */
const Section: React.FC<{ id: SettingId; icon: React.ReactNode; title: string; now?: string; focus: SettingId | null; children: React.ReactNode }> = ({
  id,
  icon,
  title,
  now,
  focus,
  children,
}) => (
  <section data-setting={id} className={`space-y-3 rounded-2xl border bg-dj-surface p-4 ${focus === id ? 'border-dj-accent ring-2 ring-dj-accent/60' : 'border-dj-line'}`}>
    <h3 className="flex items-center gap-2 text-base font-semibold">
      <span className="shrink-0 text-dj-accent">{icon}</span>
      <span className="min-w-0 flex-1">{title}</span>
      {now && <span className="shrink-0 text-sm font-semibold text-dj-accent">{now}</span>}
    </h3>
    {children}
  </section>
);

const RowButton: React.FC<{ id: SettingId; icon: React.ReactNode; label: string; note?: string; focus: SettingId | null; onClick: () => void; testId?: string }> = ({
  id,
  icon,
  label,
  note,
  focus,
  onClick,
  testId,
}) => (
  <button
    type="button"
    data-setting={id}
    data-testid={testId}
    onClick={onClick}
    className={`dj-3d-press flex min-h-[3.75rem] w-full cursor-pointer items-center gap-3 rounded-2xl border bg-dj-surface px-4 py-3 text-left ${
      focus === id ? 'border-dj-accent ring-2 ring-dj-accent/60' : 'border-dj-line'
    }`}
  >
    <span className="shrink-0 text-dj-accent">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-base font-medium leading-snug">{label}</span>
      {note && <span className="block text-sm leading-snug text-dj-muted">{note}</span>}
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
  </button>
);

const PAGE_ICONS: Record<SettingsPageId, React.FC<{ className?: string }>> = {
  place: MapPin,
  look: Palette,
  notify: Bell,
  data: CloudUpload,
  help: LifeBuoy,
};

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

type Sheet = 'city' | 'gps' | 'bell' | 'about' | 'backup' | 'feedback' | null;

/**
 * Settings: one short screen with the profile, a search box and five cards; each card opens its own
 * page (settingsIndex.ts lists what is where). Windows such as Backup lie over the page, so closing
 * them returns to it.
 */
export const SettingsSheet: React.FC<SettingsSheetProps> = ({ open, onClose }) => {
  const { language, setLanguage } = useI18n();
  const commerce = useCommerce();
  const pageTurn = usePageTurn();
  const [appearance, setAppearance] = useAppearance();
  const lensOn = useLensOn();
  const [reminders] = useReminderSettings();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [page, setPage] = useState<SettingsPageId | null>(null);
  const [focus, setFocus] = useState<SettingId | null>(null);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [, redraw] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => setLocation(getSavedUserLocation());
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (open) {
      setLocation(getSavedUserLocation());
      return;
    }
    setPage(null);
    setFocus(null);
    setQuery('');
    setSheet(null);
  }, [open]);

  // A setting found by search: bring it to the middle of its page.
  useEffect(() => {
    if (!page || !focus) return;
    const t = window.setTimeout(() => document.querySelector(`[data-testid="settings-page-${page}"] [data-setting="${focus}"]`)?.scrollIntoView({ block: 'center' }), 60);
    return () => window.clearTimeout(t);
  }, [page, focus]);

  const closePage = () => {
    setPage(null);
    setFocus(null);
  };
  useBackToClose(open, 'djSettings', onClose);
  useBackToClose(open && page !== null, 'djSettingsPage', closePage);

  const openPage = (id: SettingsPageId, setting: SettingId | null = null) => {
    setFocus(setting);
    setPage(id);
  };
  const closeSheet = () => setSheet(null);
  /** Opened from the GPS button: the picker starts finding the position right away. */
  const pickerGps = sheet === 'gps';

  const { account } = commerce;
  const tier = entitlementService.getActiveTier();
  const displayName =
    account.isGuest && account.displayName === 'Guest'
      ? pick({ or: 'ଅତିଥି', hi: 'अतिथि', en: 'Guest' })
      : account.displayName;

  const chip = (active: boolean) =>
    `min-h-[3rem] rounded-xl border px-2 py-2 text-base cursor-pointer active:scale-[0.98] transition-colors ${
      active ? 'border-dj-accent bg-dj-accent/15 text-dj-text font-semibold' : 'border-dj-line bg-dj-bg text-dj-text hover:bg-dj-surface-2'
    }`;

  const city = location ? cityLabel(location, language) : '';
  const theme = THEMES.find((t) => t.id === appearance.theme) || THEMES[0];
  const size = TEXT_SIZES.find((t) => t.id === appearance.textSize) || TEXT_SIZES[1];
  const native = hasNativeReminders();
  const backupAt = open ? lastBackupAt() : null;
  const backupDate = backupAt && !Number.isNaN(Date.parse(backupAt)) ? shortDate(language, dateKey(new Date(backupAt))) : '';
  const crashReports = crashReportsAvailable();

  /** The live line of a card: what is set now. */
  const facts: Record<SettingsPageId, string> = {
    place: `${LANGUAGE_OPTIONS.find((l) => l.id === language)?.native ?? ''} · ${city || pick({ or: 'ସହର ବାଛନ୍ତୁ', hi: 'शहर चुनें', en: 'Choose a city' })}`,
    look: `${pick(theme.label)} · ${pick(size.label)}`,
    notify: !native
      ? pick({ or: 'Android ଆପରେ ଚାଲେ', hi: 'Android ऐप में चलती हैं', en: 'Work in the Android app' })
      : reminders.morning
        ? morningTimeLabel(language, reminders.morningTime)
        : pick({ or: 'ସକାଳର ସୂଚନା ବନ୍ଦ', hi: 'सुबह की सूचना बंद', en: 'Morning note off' }),
    data: backupDate
      ? pick({ or: `ବ୍ୟାକଅପ୍ ${backupDate}`, hi: `बैकअप ${backupDate}`, en: `Backup ${backupDate}` })
      : pick({ or: 'ବ୍ୟାକଅପ୍ ହୋଇନାହିଁ', hi: 'बैकअप नहीं हुआ', en: 'No backup yet' }),
    help: pick({ or: `ସଂସ୍କରଣ ${localDigits('or', APP_VERSION_NAME)}`, hi: `संस्करण ${localDigits('hi', APP_VERSION_NAME)}`, en: `Version ${APP_VERSION_NAME}` }),
  };

  const hits = searchSettings(query).filter((h) => h.id !== 'crash' || crashReports);

  const pages: Record<SettingsPageId, () => React.ReactNode> = {
    place: () => (
      <>
        <Section id="language" focus={focus} icon={<Languages className="h-5 w-5" />} title={pick({ or: 'ଭାଷା', hi: 'भाषा', en: 'Language' })}>
          <div className="grid grid-cols-3 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-no-translit="true"
                data-testid={`settings-language-${opt.id}`}
                aria-pressed={language === opt.id}
                onClick={() => setLanguage(opt.id)}
                className={chip(language === opt.id)}
              >
                {opt.native}
              </button>
            ))}
          </div>
        </Section>

        <Section id="city" focus={focus} icon={<MapPin className="h-5 w-5" />} title={pick({ or: 'ମୋ ସହର', hi: 'मेरा शहर', en: 'My city' })}>
          <p className="text-lg font-semibold leading-snug">{city || pick({ or: 'ଚୟନ ହୋଇନାହିଁ', hi: 'चुना नहीं गया', en: 'Not chosen' })}</p>
          <p className="text-sm leading-snug text-dj-muted">
            {pick({
              or: 'ସବୁ ସମୟ ଏହି ସ୍ଥାନର ସୂର୍ଯ୍ୟୋଦୟରୁ ଗଣନା ହୁଏ।',
              hi: 'सभी समय इसी जगह के सूर्योदय से निकाले जाते हैं।',
              en: 'Every time is worked out from the sunrise of this place.',
            })}
          </p>
          <div className="grid gap-2 min-[400px]:grid-cols-2">
            <button
              type="button"
              data-testid="settings-city-btn"
              onClick={() => setSheet('city')}
              className="min-h-[3rem] cursor-pointer rounded-xl bg-dj-accent px-4 text-base font-semibold text-dj-on-accent active:scale-95"
            >
              {city
                ? pick({ or: 'ସହର ବଦଳାନ୍ତୁ', hi: 'शहर बदलें', en: 'Change city' })
                : pick({ or: 'ସହର ବାଛନ୍ତୁ', hi: 'शहर चुनें', en: 'Choose a city' })}
            </button>
            <button
              type="button"
              data-testid="settings-gps-btn"
              onClick={() => setSheet('gps')}
              className="flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dj-line px-3 text-base hover:bg-dj-surface-2"
            >
              <LocateFixed className="h-5 w-5 shrink-0 text-dj-accent" aria-hidden="true" />
              {pick({ or: 'ମୋ ସ୍ଥାନ (GPS)', hi: 'मेरी जगह (GPS)', en: 'Where I am (GPS)' })}
            </button>
          </div>
        </Section>

        <Section id="tradition" focus={focus} icon={<BookOpen className="h-5 w-5" />} title={pick({ or: 'ପଞ୍ଚାଙ୍ଗ ପଦ୍ଧତି', hi: 'पंचांग पद्धति', en: 'Panchang tradition' })}>
          <TraditionPicker language={language} onPicked={() => redraw((n) => n + 1)} />
        </Section>
      </>
    ),

    look: () => (
      <>
        <Section id="theme" focus={focus} icon={<Palette className="h-5 w-5" />} title={pick({ or: 'ରଙ୍ଗ', hi: 'रंग', en: 'Colour theme' })} now={pick(theme.label)}>
          {(['light', 'dark'] as const).map((mode) => (
            <div key={mode}>
              <p className="mb-1.5 text-xs text-dj-muted">{mode === 'light' ? pick({ or: 'ହାଲୁକା ରଙ୍ଗ', hi: 'हल्के रंग', en: 'Light' }) : pick({ or: 'ଗାଢ଼ ରଙ୍ଗ', hi: 'गहरे रंग', en: 'Dark' })}</p>
              <div className="grid max-w-sm grid-cols-5 gap-2">
                {THEMES.filter((t) => t.mode === mode).map((th) => {
                  const active = appearance.theme === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      data-testid={`settings-theme-${th.id}`}
                      aria-pressed={active}
                      aria-label={pick(th.label)}
                      title={pick(th.label)}
                      onClick={() => setAppearance({ theme: th.id })}
                      className={`grid aspect-square min-h-[44px] w-full cursor-pointer place-items-center rounded-full border-2 p-0.5 active:scale-95 ${active ? 'border-dj-accent' : 'border-dj-line'}`}
                    >
                      <span
                        aria-hidden="true"
                        className="grid h-full w-full place-items-center rounded-full shadow-inner"
                        style={{ background: `linear-gradient(135deg, ${th.swatch.bg} 0 52%, ${th.swatch.accent} 52% 100%)` }}
                      >
                        {active && (
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-dj-accent text-dj-on-accent">
                            <Check className="h-4 w-4" />
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </Section>

        <Section id="text" focus={focus} icon={<Type className="h-5 w-5" />} title={pick({ or: 'ଅକ୍ଷର ଆକାର', hi: 'अक्षर का आकार', en: 'Text size' })} now={pick(size.label)}>
          <div className="grid grid-cols-4 gap-2">
            {TEXT_SIZES.map((ts) => (
              <button
                key={ts.id}
                type="button"
                data-testid={`settings-text-${ts.id}`}
                aria-pressed={appearance.textSize === ts.id}
                aria-label={pick(ts.label)}
                onClick={() => setAppearance({ textSize: ts.id })}
                className={`grid place-items-center ${chip(appearance.textSize === ts.id)}`}
              >
                <span aria-hidden="true" style={{ fontSize: `${Math.round(20 * ts.scale * ts.scale)}px` }} className="font-semibold leading-none">
                  {language === 'or' ? 'ଅ' : language === 'hi' ? 'अ' : 'A'}
                </span>
              </button>
            ))}
          </div>
          <p className="text-sm leading-snug text-dj-muted">
            {pick({ or: 'ପୂରା ଆପର ଅକ୍ଷର ଏହି ଆକାରରେ ବଦଳେ।', hi: 'पूरे ऐप के अक्षर इसी आकार में बदलते हैं।', en: 'The letters of the whole app change to this size.' })}
          </p>
        </Section>

        <button
          type="button"
          role="switch"
          aria-checked={lensOn}
          data-setting="lens"
          data-testid="settings-zoom-lens"
          onClick={() => saveLensSetting({ on: !lensOn })}
          className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-dj-surface p-4 text-left ${focus === 'lens' ? 'border-dj-accent ring-2 ring-dj-accent/60' : 'border-dj-line'}`}
        >
          <ZoomIn className="h-6 w-6 shrink-0 text-dj-accent" aria-hidden="true" />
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
        <Section id="pageTurn" focus={focus} icon={<BookOpen className="h-5 w-5" />} title={pick({ or: 'ପୃଷ୍ଠା ଓଲଟା', hi: 'पन्ना पलटना', en: 'Page turn' })}>
          <div className="grid grid-cols-2 gap-2">
            {(['curl', 'swing'] as const).map((st) => (
              <button
                key={st}
                type="button"
                data-testid={`settings-page-turn-${st}`}
                aria-pressed={pageTurn.style === st}
                onClick={() => savePageTurn({ style: st })}
                className={chip(pageTurn.style === st)}
              >
                {st === 'curl'
                  ? pick({ or: 'କାଗଜ ମୋଡ଼', hi: 'कागज़ मुड़े', en: 'Paper curl' })
                  : pick({ or: 'ପୂରା ପୃଷ୍ଠା ଘୂରେ', hi: 'पूरा पन्ना घूमे', en: 'Whole page swings' })}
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
              className="mt-1 h-11 w-full cursor-pointer accent-[rgb(var(--dj-accent))]"
            />
          </label>
        </Section>

        <Section id="threeD" focus={focus} icon={<Box className="h-5 w-5" />} title={pick({ or: '3D ଗୁଣବତ୍ତା', hi: '3D क्वालिटी', en: '3D quality' })}>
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
                <span className="text-center text-xs leading-tight text-dj-muted">{pick(q.hint)}</span>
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
      </>
    ),

    notify: () => (
      <>
        {native ? (
          <ReminderPermissionCard show={reminders.morning || reminders.family} />
        ) : (
          <p data-testid="settings-notify-web" className="rounded-2xl border border-dj-line bg-dj-surface p-4 text-sm leading-relaxed">
            {pick({
              or: 'ଆପ୍ ବନ୍ଦ ଥିବାବେଳେ ସୂଚନା କେବଳ Android ଆପରେ ଆସେ। ଏଠାରେ ବାଛିଥିବା ସେଟିଂ ସେଭ୍ ରହିବ।',
              hi: 'ऐप बंद होने पर सूचना केवल Android ऐप में आती है। यहाँ चुनी हुई सेटिंग सहेजी रहेगी।',
              en: 'With the app closed, notes arrive only in the Android app. What you choose here is kept.',
            })}
          </p>
        )}
        <Section id="morning" focus={focus} icon={<Sunrise className="h-5 w-5" />} title={pick({ or: 'ପ୍ରତି ସକାଳର ସୂଚନା', hi: 'हर सुबह की सूचना', en: 'A note every morning' })}>
          <p className="text-sm leading-snug text-dj-muted">
            {pick({
              or: 'ସେହି ଦିନର ତିଥି, ବ୍ରତ ବା ପର୍ବ ଓ ପ୍ରସ୍ତୁତ ଶୁଭ ବାର୍ତ୍ତା।',
              hi: 'उस दिन की तिथि, व्रत या पर्व और तैयार शुभ संदेश।',
              en: 'The Tithi of the day, its vrat or festival and a ready greeting.',
            })}
          </p>
          <MorningNoteSwitch testId="settings-morning" />
        </Section>
        <Section id="family" focus={focus} icon={<Users className="h-5 w-5" />} title={pick({ or: 'ପରିବାରର ତିଥି', hi: 'परिवार की तिथियाँ', en: 'Family Tithi dates' })}>
          <FamilyDatesSwitch testId="settings-family-dates" />
          <button type="button" data-testid="settings-open-family" onClick={() => { onClose(); openTithiYaad(); }} className="min-h-[2.75rem] w-full cursor-pointer rounded-xl border border-dj-line bg-dj-bg px-3 text-sm font-semibold">
            {pick({ or: 'ତିଥି ଦେଖନ୍ତୁ ବା ଯୋଡ଼ନ୍ତୁ', hi: 'तिथियाँ देखें या जोड़ें', en: 'See or add dates' })}
          </button>
        </Section>
        <RowButton
          id="planner"
          focus={focus}
          testId="settings-open-planner"
          icon={<AlarmClock className="h-6 w-6" />}
          label={pick({ or: 'କାମର ଆଲାର୍ମ', hi: 'काम का अलार्म', en: 'Alarms for tasks' })}
          note={pick({ or: 'ପ୍ଲାନରରେ ପ୍ରତି କାମ ପାଇଁ ଅଲଗା ଲଗାନ୍ତୁ', hi: 'प्लानर में हर काम के लिए अलग लगाएँ', en: 'Set one for each task in the Planner' })}
          onClick={() => {
            onClose();
            window.setTimeout(() => {
              window.location.hash = 'todo';
            }, 50);
          }}
        />
        <RowButton
          id="sound"
          focus={focus}
          icon={<Music className="h-6 w-6" />}
          label={pick(NOTIFICATION_SOUND_TITLE)}
          testId="settings-bell-btn"
          onClick={() => {
            playQuickHeaderBellChime();
            setSheet('bell');
          }}
        />
      </>
    ),

    data: () => (
      <>
        <RowButton
          id="profile"
          focus={focus}
          icon={<UserRound className="h-6 w-6" />}
          label={pick({ or: 'ମୋ ନାମ ଓ ଫଟୋ', hi: 'मेरा नाम और फ़ोटो', en: 'My name and photo' })}
          note={displayName}
          onClick={() => entitlementService.openWelcomeModal()}
        />
        <RowButton
          id="vault"
          focus={focus}
          icon={<Crown className="h-6 w-6" />}
          label={
            isAppAllFree()
              ? pick({ or: 'ମୋ ଖାତା ଓ ସେଭ୍ କୁଣ୍ଡଳୀ', hi: 'मेरा खाता व सहेजी कुण्डलियाँ', en: 'My account and saved Kundalis' })
              : pick({ or: 'PRO ଓ ମୋ ଆକାଉଣ୍ଟ', hi: 'PRO व मेरा खाता', en: 'PRO and my account' })
          }
          onClick={() => {
            onClose();
            entitlementService.openModal({ tab: tier === 'free' && !isAppAllFree() ? 'plans' : 'vault' });
          }}
        />
        <RowButton
          id="backup"
          focus={focus}
          icon={<CloudUpload className="h-6 w-6" />}
          label={pick({ or: 'ବ୍ୟାକଅପ୍ (Google Drive)', hi: 'बैकअप (Google Drive)', en: 'Backup (Google Drive)' })}
          note={facts.data}
          testId="settings-backup-btn"
          onClick={() => setSheet('backup')}
        />
        <KeptOnPhone language={language} />
        <div data-setting="delete" className={`rounded-2xl border bg-dj-surface px-4 py-3 ${focus === 'delete' ? 'border-dj-accent ring-2 ring-dj-accent/60' : 'border-dj-line'}`}>
          <DeleteDataCard language={language} onBackup={() => setSheet('backup')} />
        </div>
      </>
    ),

    help: () => (
      <>
        <RowButton
          id="tour"
          focus={focus}
          testId="settings-replay-tour"
          icon={<Sparkles className="h-6 w-6" />}
          label={pick({ or: 'ଆପ୍ ଗାଇଡ୍ ପୁଣି ଦେଖନ୍ତୁ', hi: 'ऐप गाइड दोबारा देखें', en: 'Show the app guide again' })}
          onClick={() => {
            onClose();
            requestAppTour();
          }}
        />
        <RowButton
          id="feedback"
          focus={focus}
          icon={<Star className="h-6 w-6" />}
          label={pick({ or: 'ମୂଲ୍ୟାଙ୍କନ ଓ ମତାମତ', hi: 'रेटिंग व सुझाव', en: 'Rate and feedback' })}
          testId="settings-feedback-btn"
          onClick={() => setSheet('feedback')}
        />
        {supportReady() && (
          <RowButton
            id="support"
            focus={focus}
            icon={<HandHeart className="h-6 w-6" />}
            label={pick({ or: 'ଆପ୍‌କୁ ସହଯୋଗ', hi: 'ऐप को सहयोग', en: 'Support the app' })}
            testId="settings-support-btn"
            onClick={openSupport}
          />
        )}
        {crashReports && (
          <div data-setting="crash" className={focus === 'crash' ? 'rounded-2xl ring-2 ring-dj-accent/60' : ''}>
            <CrashReportsSwitch language={language} />
          </div>
        )}
        <RowButton
          id="about"
          focus={focus}
          icon={<Info className="h-6 w-6" />}
          testId="settings-about-btn"
          label={pick({ or: 'ଆପ୍ ବିଷୟରେ ଓ ସୂଚନା', hi: 'ऐप के बारे में व सूचना', en: 'About the app and notes' })}
          note={facts.help}
          onClick={() => setSheet('about')}
        />
      </>
    ),
  };

  if (!open) return null;
  const shown = SETTINGS_PAGES.find((p) => p.id === page);

  return (
    <>
      <DetailScreen
        language={language}
        title={pick({ or: 'ସେଟିଂସ୍', hi: 'सेटिंग्स', en: 'Settings' })}
        onClose={() => {
          if (!sheet && !page) onClose();
        }}
        testId="dj-settings-sheet"
      >
        {/* Profile */}
        <button
          type="button"
          data-testid="settings-profile"
          onClick={() => entitlementService.openWelcomeModal()}
          className="dj-gloss dj-gloss-still flex w-full cursor-pointer items-center gap-3 rounded-3xl border border-dj-line bg-dj-surface p-4 text-left shadow-sm"
        >
          <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dj-accent/60 bg-dj-accent/15 text-dj-accent">
            {account.photoDataUrl ? <img src={account.photoDataUrl} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-7 w-7" aria-hidden="true" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-lg font-bold">
              <span className="truncate">{displayName}</span>
              <TwinkleStars seed={11} />
            </span>
            <span className="block text-sm text-dj-muted">
              {isAppAllFree()
                ? pick({ or: 'ଏବେ ସବୁ ମାଗଣା', hi: 'अभी सब कुछ मुफ़्त', en: 'Everything is free for now' })
                : tier === 'free' ? pick({ or: 'ମାଗଣା ପ୍ଲାନ୍', hi: 'फ्री प्लान', en: 'Free plan' }) : tier === 'pro' ? 'PRO' : 'Acharya PRO'}
            </span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-dj-accent">{pick({ or: 'ବଦଳାନ୍ତୁ', hi: 'बदलें', en: 'Edit' })}</span>
        </button>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-dj-muted" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="settings-search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={pick({ or: 'ସେଟିଂ ଖୋଜନ୍ତୁ', hi: 'सेटिंग खोजें', en: 'Find a setting' })}
            aria-label={pick({ or: 'ସେଟିଂ ଖୋଜନ୍ତୁ', hi: 'सेटिंग खोजें', en: 'Find a setting' })}
            className="min-h-[3rem] w-full rounded-2xl border border-dj-line bg-dj-surface pl-11 pr-12 text-base text-dj-text outline-none placeholder:text-dj-muted focus:border-dj-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={pick({ or: 'ଲିଭାନ୍ତୁ', hi: 'साफ़ करें', en: 'Clear' })}
              className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-dj-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {query.trim() ? (
          <div data-testid="settings-hits" className="space-y-2">
            {hits.map((h) => (
              <button
                key={h.id}
                type="button"
                data-testid={`settings-hit-${h.id}`}
                onClick={() => openPage(h.page, h.id)}
                className="dj-3d-press flex min-h-[3.5rem] w-full cursor-pointer items-center gap-3 rounded-2xl border border-dj-line bg-dj-surface px-4 py-2.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium leading-snug">{pick(h.label)}</span>
                  <span className="block text-sm text-dj-muted">{pick(SETTINGS_PAGES.find((p) => p.id === h.page)!.title)}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-dj-muted" aria-hidden="true" />
              </button>
            ))}
            {!hits.length && (
              <p className="rounded-2xl bg-dj-surface-2 p-4 text-center text-sm text-dj-muted">
                {pick({ or: 'ଏପରି ସେଟିଂ ମିଳିଲା ନାହିଁ।', hi: 'ऐसी कोई सेटिंग नहीं मिली।', en: 'No such setting found.' })}
              </p>
            )}
          </div>
        ) : (
          <div data-testid="settings-cards" className="grid grid-cols-2 gap-2.5">
            {SETTINGS_PAGES.map((p) => {
              const Icon = PAGE_ICONS[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`settings-card-${p.id}`}
                  onClick={() => openPage(p.id)}
                  className={`dj-hub-card dj-tone-${p.tone} dj-3d-press relative flex min-w-0 cursor-pointer gap-x-3 overflow-hidden rounded-3xl border p-3.5 text-left shadow-md ${
                    p.id === 'place' ? 'col-span-2 items-center' : 'min-h-[8.5rem] flex-col'
                  }`}
                >
                  <span className={`dj-3d-tile dj-tone-tile-${p.tone} grid h-12 w-12 shrink-0 place-items-center rounded-2xl`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className={`block min-w-0 ${p.id === 'place' ? 'flex-1' : 'mt-2.5'}`}>
                    <span className="block text-base font-bold leading-tight text-dj-text">{pick(p.title)}</span>
                    <span data-testid={`settings-fact-${p.id}`} className="dj-tone-text mt-1 block text-sm font-semibold leading-snug">
                      {facts[p.id]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </DetailScreen>

      {shown && (
        <DetailScreen
          key={shown.id}
          language={language}
          title={pick(shown.title)}
          onClose={() => {
            if (!sheet) closePage();
          }}
          testId={`settings-page-${shown.id}`}
        >
          {pages[shown.id]()}
        </DetailScreen>
      )}

      <AllIndiaLocationPickerModal
        open={sheet === 'city' || pickerGps}
        onClose={closeSheet}
        language={language}
        currentLocation={location || ODISHA_CITIES[0]}
        onSelectLocation={(loc) => {
          saveUserLocation(loc);
          setLocation(loc);
          closeSheet();
        }}
        startWithGps={pickerGps}
        mode="full"
      />

      <AboutAppSheet open={sheet === 'about'} onClose={closeSheet} />
      <BackupSheet open={sheet === 'backup'} onClose={closeSheet} />
      <FeedbackSheet open={sheet === 'feedback'} onClose={closeSheet} />
      <SacredBellRingtoneModal open={sheet === 'bell'} onClose={closeSheet} />
    </>
  );
};
