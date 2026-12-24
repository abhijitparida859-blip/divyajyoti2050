import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  Award,
  BookOpen,
  Box,
  ChevronRight,
  CloudUpload,
  FileText,
  HandHeart,
  Info,
  Languages,
  LocateFixed,
  MapPin,
  Music,
  Palette,
  ReceiptText,
  Sparkles,
  Star,
  Sunrise,
  Type,
  UserRound,
  Users,
  ZoomIn,
} from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import { APP_VERSION_NAME } from '../../core/appLinks';
import { BACKUP_EVENT, autoState } from '../../core/backup/autoBackup';
import { driveBackupReady, lastBackupAt, quietBackupPossible } from '../../core/backup/googleDrive';
import { crashReportsAvailable } from '../../core/crash/crashReports';
import { dailyPlace, dateKey, localDigits, shortDate } from '../../core/daily/dailyCommon';
import { hasNativeReminders, morningTimeLabel } from '../../core/daily/dailyReminders';
import { openSupport, supportReady } from '../../core/support/support';
import { openTithiYaad } from '../../core/ui/dailyScreens';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { CrashReportsSwitch } from './CrashReportsSwitch';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  isSavedLocationGuess,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, PAN_INDIA_PANCHANG_EDITIONS, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { ODIA_TRADITION } from '../../core/panjika/odiaTradition';
import { THEMES, THREE_D_QUALITIES, isLowEndDevice, useAppearance } from '../../core/ui/appearance';
import { requestAppTour } from '../../core/ui/appTour';
import { saveLensSetting, useLensOn } from '../../core/ui/zoomLens';
import { PAGE_TURN_SPEED_MAX, PAGE_TURN_SPEED_MIN, savePageTurn, usePageTurn } from '../../core/ui/pageTurn';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { FamilyDatesSwitch, MorningNoteSwitch, useReminderSettings } from '../daily/ReminderSwitches';
import { ReminderPermissionCard } from '../daily/ReminderPermissionCard';
import { DetailScreen } from '../ui/DetailScreen';
import { AboutAppSheet } from './AboutAppSheet';
import { BackupSheet } from './BackupSheet';
import { BellPicker, NOTIFICATION_SOUND_TITLE } from './BellPicker';
import { DeleteDataCard } from './DeleteDataCard';
import { KeptOnPhone } from './KeptOnPhone';
import { FeedbackSheet } from './FeedbackSheet';
import { MorningNoteExample, MorningSun } from './MorningSun';
import { isUnnamed } from './ProfileFace';
import { SettingsHome } from './SettingsHome';
import { SOURCES_TITLE, SourcesSheet } from './SourcesSheet';
import { TextSizer, ThemeMirrors } from './ThemeMirror';
import { TraditionPicker } from './TraditionPicker';
import { SETTINGS_PAGES, type SettingId, type SettingsPageId, type Tri } from './settingsIndex';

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

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

type Sheet = 'city' | 'gps' | 'about' | 'backup' | 'feedback' | 'sources' | null;

/** The state of the Drive backup in plain words; green only when a fresh copy really lies there. */
function backupLine(language: Language, pick: (t: Tri) => string): { ok: boolean; title: string; note: string } {
  const at = Date.parse(lastBackupAt() || '');
  const date = Number.isNaN(at) ? '' : shortDate(language, dateKey(new Date(at)));
  const auto = autoState();
  const last = date ? pick({ or: `ଶେଷ ବ୍ୟାକଅପ୍ ${date}`, hi: `आख़िरी बैकअप ${date}`, en: `Last backup ${date}` }) : pick({ or: 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ବ୍ୟାକଅପ୍ ନାହିଁ', hi: 'अभी तक कोई बैकअप नहीं', en: 'No backup so far' });
  if (!driveBackupReady()) return { ok: false, title: pick({ or: 'ସବୁ କିଛି ଏହି ଫୋନରେ', hi: 'सब कुछ इसी फ़ोन में', en: 'Everything is on this phone' }), note: pick({ or: 'ବ୍ୟାକଅପ୍ ଏହି ସଂସ୍କରଣରେ ନାହିଁ', hi: 'बैकअप इस संस्करण में नहीं है', en: 'This version has no backup' }) };
  if (auto.on && quietBackupPossible()) {
    if (auto.problem) return { ok: false, title: pick({ or: 'ବ୍ୟାକଅପ୍ ଅଟକିଛି', hi: 'बैकअप रुका हुआ है', en: 'The backup has stopped' }), note: last };
    return { ok: Boolean(date), title: pick({ or: 'ବ୍ୟାକଅପ୍ ନିଜେ ନିଜେ ଚାଲୁ', hi: 'बैकअप अपने-आप चालू', en: 'Backup runs by itself' }), note: last };
  }
  if (date) return { ok: Date.now() - at < 30 * 86_400_000, title: pick({ or: 'ବ୍ୟାକଅପ୍ ନିଆଯାଇଛି', hi: 'बैकअप लिया हुआ है', en: 'A backup is kept' }), note: last };
  return { ok: false, title: pick({ or: 'ବ୍ୟାକଅପ୍ ନିଆଯାଇନାହିଁ', hi: 'बैकअप नहीं लिया गया', en: 'No backup yet' }), note: pick({ or: 'ଫୋନ୍ ବଦଳାଇଲେ ଜିନିଷ ଫେରାଇବା ପାଇଁ', hi: 'फ़ोन बदलने पर चीज़ें वापस लाने के लिए', en: 'It brings your things back on a new phone' }) };
}

/**
 * Settings: the first page (SettingsHome.tsx) under the sky of the user's place, and five pages of
 * settings (settingsIndex.ts lists what is where). Windows such as Backup lie over the page, so
 * closing them returns to it.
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
  const [sheet, setSheet] = useState<Sheet>(null);
  const [, redraw] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => setLocation(getSavedUserLocation());
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const again = () => redraw((n) => n + 1);
    window.addEventListener(BACKUP_EVENT, again);
    return () => window.removeEventListener(BACKUP_EVENT, again);
  }, []);

  useEffect(() => {
    if (open) {
      setLocation(getSavedUserLocation());
      return;
    }
    setPage(null);
    setFocus(null);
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
  const displayName = isUnnamed(account) ? pick({ or: 'ଏପର୍ଯ୍ୟନ୍ତ ଲେଖାଯାଇନାହିଁ', hi: 'अभी नहीं लिखा', en: 'Not written yet' }) : account.displayName;

  const chip = (active: boolean) =>
    `min-h-[3rem] rounded-xl border px-2 py-2 text-base cursor-pointer active:scale-[0.98] transition-colors ${
      active ? 'border-dj-accent bg-dj-accent/15 text-dj-text font-semibold' : 'border-dj-line bg-dj-bg text-dj-text hover:bg-dj-surface-2'
    }`;

  const chosen = open && location && !isSavedLocationGuess() ? location : null;
  const city = cityLabel(chosen, language);
  const theme = THEMES.find((t) => t.id === appearance.theme) || THEMES[0];
  const native = hasNativeReminders();
  const backup = open ? backupLine(language, pick) : { ok: false, title: '', note: '' };
  const where = chosen ? dailyPlace() : null;
  const edition = PAN_INDIA_PANCHANG_EDITIONS.find((e) => e.id === where?.editionId);
  const tradition = !where ? '' : where.stateEn === 'Odisha' ? ODIA_TRADITION[language] : edition ? pick({ or: edition.nameOr, hi: edition.nameHi, en: edition.nameEn }) : city;
  const crashReports = crashReportsAvailable();

  /** The live line of a card: what is set now. */
  const facts: Record<SettingsPageId, string> = {
    place: tradition || pick({ or: 'ସହର ବାଛନ୍ତୁ', hi: 'शहर चुनें', en: 'Choose a city' }),
    look: pick({ or: `${localDigits('or', String(THEMES.length))}ଟି ରଙ୍ଗ`, hi: `${localDigits('hi', String(THEMES.length))} रंग`, en: `${THEMES.length} colours` }),
    notify: !native
      ? pick({ or: 'Android ଆପରେ ଚାଲେ', hi: 'Android ऐप में चलती हैं', en: 'Work in the Android app' })
      : reminders.morning
        ? morningTimeLabel(language, reminders.morningTime)
        : pick({ or: 'ସକାଳର ସୂଚନା ବନ୍ଦ', hi: 'सुबह की सूचना बंद', en: 'Morning note off' }),
    data: backup.note,
    help: pick({ or: 'ଗାଇଡ୍, ମତାମତ', hi: 'गाइड, सुझाव', en: 'Guide, feedback' }),
  };
  const version = pick({ or: `ସଂସ୍କରଣ ${localDigits('or', APP_VERSION_NAME)}`, hi: `संस्करण ${localDigits('hi', APP_VERSION_NAME)}`, en: `Version ${APP_VERSION_NAME}` });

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
          <TraditionPicker language={language} onPicked={() => redraw((n) => n + 1)} onChooseCity={() => setSheet('city')} />
        </Section>
      </>
    ),

    look: () => (
      <>
        <Section id="theme" focus={focus} icon={<Palette className="h-5 w-5" />} title={pick({ or: 'ରଙ୍ଗ', hi: 'रंग', en: 'Colour theme' })} now={pick(theme.label)}>
          <ThemeMirrors />
        </Section>

        <Section id="text" focus={focus} icon={<Type className="h-5 w-5" />} title={pick({ or: 'ଅକ୍ଷର ଆକାର', hi: 'अक्षर का आकार', en: 'Text size' })}>
          <TextSizer />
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

        <Section id="threeD" focus={focus} icon={<Box className="h-5 w-5" />} title={pick({ or: '3D ଓ ଆନିମେସନ୍', hi: '3D और एनिमेशन', en: '3D and animation' })}>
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
              or: 'ଫୋନ୍ ଗରମ ହେଲେ ବା ଅଟକିଲେ "ହାଲୁକା" ବାଛନ୍ତୁ। ସେଥିରେ ସଜାଣିର ଚଳନ ଅଟକେ ଓ 3D ହାଲୁକା ଚାଲେ; କୌଣସି ସୁବିଧା କମେ ନାହିଁ।',
              hi: 'फ़ोन गरम हो या अटके तो "लाइट" चुनें। उसमें सजावट की हलचल रुकती है और 3D हल्का चलता है; कोई सुविधा कम नहीं होती।',
              en: 'Pick "Lite" if your phone heats up or lags. It holds the decoration still and draws 3D lighter; no feature goes missing.',
            })}
          </p>
          {appearance.threeD === 'auto' && (
            <p data-testid="settings-3d-auto" className="text-sm font-semibold text-dj-text">
              {isLowEndDevice()
                ? pick({ or: 'ଏହି ଫୋନ୍ ପାଇଁ ଏବେ "ହାଲୁକା" ଚାଲୁଛି।', hi: 'इस फ़ोन पर अभी "लाइट" चल रहा है।', en: 'On this phone it now runs as "Lite".' })
                : pick({ or: 'ଏହି ଫୋନ୍ ପାଇଁ ଏବେ "ପୂର୍ଣ୍ଣ" ଚାଲୁଛି।', hi: 'इस फ़ोन पर अभी "फुल" चल रहा है।', en: 'On this phone it now runs as "Full".' })}
            </p>
          )}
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
          <MorningNoteSwitch testId="settings-morning" noTimes />
          {reminders.morning && (
            <>
              <MorningSun />
              <MorningNoteExample />
            </>
          )}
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
        <Section id="sound" focus={focus} icon={<Music className="h-5 w-5" />} title={pick(NOTIFICATION_SOUND_TITLE)}>
          <p className="text-sm leading-snug text-dj-muted">
            {native
              ? pick({ or: 'ଛୁଇଁଲେ ଶୁଣାଯିବ। ସକାଳ ଓ ପରିବାର ସୂଚନା ଏହି ଧ୍ୱନିରେ ବାଜିବ।', hi: 'छूते ही सुनें। सुबह और परिवार की सूचना इसी ध्वनि से बजेगी।', en: 'Tap to hear it. The morning and family notes ring with this sound.' })
              : pick({ or: 'ଛୁଇଁଲେ ଶୁଣାଯିବ। Android ଆପରେ ସୂଚନା ଏହି ଧ୍ୱନିରେ ବାଜେ।', hi: 'छूते ही सुनें। Android ऐप में सूचना इसी ध्वनि से बजती है।', en: 'Tap to hear it. In the Android app the notes ring with this sound.' })}
          </p>
          <BellPicker language={language} />
        </Section>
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
          testId="settings-vault-btn"
          icon={<Users className="h-6 w-6" />}
          label={pick({ or: 'ମୋ କୁଣ୍ଡଳୀ', hi: 'मेरी कुण्डलियाँ', en: 'My Kundalis' })}
          note={
            commerce.vault.length
              ? pick({ or: `${localDigits('or', String(commerce.vault.length))}ଟି ସେଭ୍ ଅଛି`, hi: `${localDigits('hi', String(commerce.vault.length))} सहेजी हुई`, en: `${commerce.vault.length} saved` })
              : pick({ or: 'ଏପର୍ଯ୍ୟନ୍ତ କିଛି ସେଭ୍ ନାହିଁ', hi: 'अभी कोई सहेजी नहीं है', en: 'None saved yet' })
          }
          onClick={() => entitlementService.openModal({ tab: 'vault' })}
        />
        <RowButton
          id="backup"
          focus={focus}
          icon={<CloudUpload className="h-6 w-6" />}
          label={pick({ or: 'ବ୍ୟାକଅପ୍ (Google Drive)', hi: 'बैकअप (Google Drive)', en: 'Backup (Google Drive)' })}
          note={`${backup.title} · ${backup.note}`}
          testId="settings-backup-btn"
          onClick={() => setSheet('backup')}
        />
        <KeptOnPhone language={language} />
        <RowButton
          id="purchases"
          focus={focus}
          testId="settings-purchases-btn"
          icon={<ReceiptText className="h-6 w-6" />}
          label={pick({ or: 'ମୋ କ୍ରୟ ଓ ବନ୍ଧୁ', hi: 'मेरी ख़रीद और दोस्त', en: 'Purchases and friends' })}
          note={pick({ or: 'Google Play କ୍ରୟ ଫେରାନ୍ତୁ, ଆପର ଲିଙ୍କ୍ ପଠାନ୍ତୁ', hi: 'Google Play की ख़रीद वापस लाएँ, ऐप का लिंक भेजें', en: 'Restore Google Play purchases, send the app link' })}
          onClick={() => entitlementService.openModal({ tab: 'account' })}
        />
        <RowButton
          id="acharya"
          focus={focus}
          testId="settings-acharya-btn"
          icon={<Award className="h-6 w-6" />}
          label={pick({ or: 'ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ', hi: 'आचार्य स्टूडियो', en: 'Acharya Studio' })}
          note={pick({ or: 'ପଣ୍ଡିତଙ୍କ ପାଇଁ: ମିଳନ PDF ରେ ନିଜ ନାମ', hi: 'पंडित जी के लिए: मिलान PDF में अपना नाम', en: 'For priests: your own name in the matching PDF' })}
          onClick={() => entitlementService.openModal({ tab: 'acharya' })}
        />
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
          note={version}
          onClick={() => setSheet('about')}
        />
        <RowButton id="sources" focus={focus} icon={<FileText className="h-6 w-6" />} testId="settings-sources-btn" label={pick(SOURCES_TITLE)} onClick={() => setSheet('sources')} />
      </>
    ),
  };

  if (!open) return null;
  const shown = SETTINGS_PAGES.find((p) => p.id === page);

  return (
    <>
      <SettingsHome
        account={account}
        city={city}
        languages={LANGUAGE_OPTIONS}
        facts={facts}
        backup={backup}
        hidden={new Set<SettingId>(crashReports ? [] : ['crash'])}
        covered={sheet !== null || page !== null}
        onProfile={() => entitlementService.openWelcomeModal()}
        onOpen={(id, setting) => openPage(id, setting ?? null)}
        onClose={() => {
          if (!sheet && !page) onClose();
        }}
      />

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
      <SourcesSheet open={sheet === 'sources'} onClose={closeSheet} />
    </>
  );
};
