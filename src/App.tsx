import React, { Suspense, lazy, useCallback, useEffect, useState, useTransition } from 'react';
import { I18nProvider, useI18n } from './localization/i18n';
import { ANTI_SCREENSHOT_LOCK_ENABLED, useAntiScreenshotGuard } from './core/security/screenCaptureGuard';
import { Header } from './components/layout/Header';
import type { NavTab } from './components/layout/navTab';
import { BottomNav } from './components/layout/BottomNav';
import { FirstLaunchSetup } from './components/onboarding/FirstLaunchSetup';
import { isFirstLaunchSetupNeeded } from './core/ui/firstLaunch';
import { AppTour } from './components/onboarding/AppTour';
import { ShareSheet } from './components/common/ShareSheet';
import { StorageNotice } from './components/common/StorageNotice';
import { BackupHint } from './components/settings/BackupHint';
import { BackupSheet } from './components/settings/BackupSheet';
import { useAutoBackup } from './core/backup/autoBackup';
import { ZoomLens } from './components/common/ZoomLens';
import { TravelLocationBanner } from './components/layout/TravelLocationBanner';
import { LocationGuessBanner } from './components/layout/LocationGuessBanner';
import { isAppTourDone, markAppTourDone, START_APP_TOUR_EVENT } from './core/ui/appTour';
import { applyAppearanceToDocument, loadAppearance } from './core/ui/appearance';
import { PanjikaView } from './components/panjika/PanjikaView';
import { AccountVaultModal } from './components/commerce/AccountVaultModal';
import { WelcomeOnboardingModal } from './components/commerce/WelcomeOnboardingModal';
import { entitlementService } from './core/commerce/entitlementService';
import { loadDailyNotifPrefs, loadPrimaryDailyProfile, shouldFireTodayNotification } from './core/jataka/dailyProfile';
import { hasNativeReminders } from './core/daily/dailyReminders';
import { OPEN_COMPASS_EVENT } from './core/ui/compass';
import { OPEN_PRINT_STUDIO_EVENT } from './core/ui/printStudio';
import { OPEN_VIVAH_STUDIO_EVENT } from './core/ui/vivahStudio';
import { OPEN_SUPPORT_EVENT, supportReady } from './core/support/support';
import { OPEN_JOURNEY_EVENT, OPEN_TITHI_YAAD_EVENT } from './core/ui/dailyScreens';
import { useDailyReminderSync } from './core/daily/useDailyReminderSync';
import { useAlarmPlanSync } from './core/todo/useAlarmPlanSync';
import { useHomeWidgetSync } from './core/widget/useHomeWidgetSync';
import { useBackToClose } from './core/ui/useBackToClose';
import { useVisibilitySafeInterval } from './core/perf/useFrameThrottle';
import { whenQuiet } from './core/perf/whenQuiet';
import { isMissingPart } from './core/perf/newVersion';
import { SoundPageHost } from './components/layout/SoundPageHost';
import { RunningBar } from './components/layout/RunningBar';
import { getSavedUserLocation, LOCATION_CHANGED_EVENT } from './core/geo/mobileLocationService';
import { inferStateFromLocation, ODISHA_CITIES } from './core/panjika/odia_calendar_engine';
import { reportWebError } from './core/crash/crashReports';

// Code-split heavy secondary suites so initial PC & Mobile boot parses <40% JS and uses minimal RAM
const loadCalendar = () => import('./components/calendar/OdiaCalendarView');
const OdiaCalendarView = lazy(() => loadCalendar().then(m => ({ default: m.OdiaCalendarView })));
const loadSettings = () => import('./components/settings/SettingsSheet');
const SettingsSheet = lazy(() => loadSettings().then(m => ({ default: m.SettingsSheet })));
const KundaliRenderer = lazy(() => import('./components/jataka/KundaliRenderer').then(m => ({ default: m.KundaliRenderer })));
const MilanMatchView = lazy(() => import('./components/milan/MilanMatchView').then(m => ({ default: m.MilanMatchView })));
const DigitalMala108 = lazy(() => import('./components/mala/DigitalMala108').then(m => ({ default: m.DigitalMala108 })));
const CalmStudio = lazy(() => import('./components/meditation/CalmStudio').then(m => ({ default: m.CalmStudio })));
const SmartVedicTodo = lazy(() => import('./components/todo/SmartVedicTodo').then(m => ({ default: m.SmartVedicTodo })));
const FullCompass = lazy(() => import('./components/compass/FullCompass').then(m => ({ default: m.FullCompass })));
const CalendarPrintStudio = lazy(() => import('./components/print/CalendarPrintStudio').then(m => ({ default: m.CalendarPrintStudio })));
const VivahInviteStudio = lazy(() => import('./components/wedding/VivahInviteStudio').then(m => ({ default: m.VivahInviteStudio })));
const SupportScreen = lazy(() => import('./components/support/SupportScreen').then(m => ({ default: m.SupportScreen })));
const TithiYaadScreen = lazy(() => import('./components/daily/TithiYaadScreen').then(m => ({ default: m.TithiYaadScreen })));
const JourneyScreen = lazy(() => import('./components/daily/JourneyScreen').then(m => ({ default: m.JourneyScreen })));
const AdvancePalmReader = lazy(() => import('./components/palm/AdvancePalmReader').then(m => ({ default: m.AdvancePalmReader })));

interface ErrorBoundaryProps {
  children: React.ReactNode;
  language?: 'or' | 'hi' | 'en';
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    reportWebError(error);
  }

  render() {
    if (this.state.hasError) {
      const lang =
        this.props.language ||
        (typeof localStorage !== 'undefined' ? (localStorage.getItem('divyajyoti_lang') as 'or' | 'hi' | 'en' | null) : null) ||
        'hi';
      // A part of the website that did not load stays missing until the page is opened again.
      const missing = isMissingPart(this.state.error);
      const title = missing
        ? lang === 'or'
          ? 'ଏହି ଅଂଶ ଖୋଲିଲା ନାହିଁ'
          : lang === 'hi'
          ? 'यह हिस्सा नहीं खुला'
          : 'This part did not open'
        : lang === 'or'
          ? 'ପ୍ରଦର୍ଶନରେ ତ୍ରୁଟି ଦେଖାଦେଇଛି'
          : lang === 'hi'
          ? 'प्रदर्शन में त्रुटि आई है'
          : 'Display Error Encountered';
      const why =
        lang === 'or'
          ? 'ଇଣ୍ଟରନେଟ୍ ଦେଖି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ। ସେଭ୍ ହୋଇଥିବା ସବୁ ଯେମିତି ଥିଲା ସେମିତି ଅଛି।'
          : lang === 'hi'
          ? 'इंटरनेट देखकर फिर कोशिश करें। सहेजा हुआ सब कुछ वैसा ही है।'
          : 'Check the internet and try again. Everything you saved is still there.';
      const retryLabel =
        lang === 'or'
          ? '🔄 ପୁନର୍ବାର ଚେଷ୍ଟା କରନ୍ତୁ'
          : lang === 'hi'
          ? '🔄 पुनः प्रयास करें'
          : '🔄 Try Again';
      return (
        <div className="p-8 bg-cosmic-950/90 border border-rose-500/40 rounded-3xl text-center space-y-4 my-8 max-w-2xl mx-auto">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold text-rose-300 font-serif">{title}</h2>
          {missing ? (
            <p className="text-sm text-slate-200 max-w-xl mx-auto">{why}</p>
          ) : (
            <p className="text-xs text-slate-300 font-mono bg-black/50 p-3 rounded-xl max-w-xl mx-auto overflow-x-auto text-left">
              {this.state.error?.message || 'Unknown error occurred'}
            </p>
          )}
          <button
            type="button"
            onClick={() => (missing ? window.location.reload() : this.setState({ hasError: false, error: null }))}
            className="min-h-[2.75rem] px-5 py-2.5 bg-gradient-to-r from-cosmic-gold to-amber-500 text-cosmic-950 font-bold text-xs rounded-xl cursor-pointer hover:shadow-lg transition-all"
          >
            {retryLabel}
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const VALID_TABS: NavTab[] = [
  'panjika',
  'calendar',
  'jataka',
  'milan',
  'mala',
  'meditation',
  'todo',
  'palm',
];

/** Pages already redesigned with dj-* theme tokens (they follow light themes too). */
const REDESIGNED_TABS: ReadonlySet<NavTab> = new Set<NavTab>(['panjika', 'calendar', 'todo', 'jataka', 'milan', 'mala', 'meditation', 'palm']);

const TabScrollReset: React.FC<{ activeTab: NavTab; onReset: () => void }> = React.memo(({ activeTab, onReset }) => {
  React.useEffect(() => {
    onReset();
    if (typeof window !== 'undefined') {
      const raf1 = window.requestAnimationFrame(() => onReset());
      const t = window.setTimeout(() => onReset(), 60);
      return () => {
        window.cancelAnimationFrame(raf1);
        window.clearTimeout(t);
      };
    }
  }, [activeTab, onReset]);
  return null;
});

const MainAppContent: React.FC = () => {
  const { t, language, tTithiFromKey, tNakshatra, formatTime, formatNumber } = useI18n();
  const [, startTabTransition] = useTransition();
  const { captureAlertVisible, dismissCaptureAlert } = useAntiScreenshotGuard(ANTI_SCREENSHOT_LOCK_ENABLED);
  const [morningBanner, setMorningBanner] = useState<{ title: string; body: string } | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [isOdishaState, setIsOdishaState] = useState<boolean>(() => {
    const savedLoc = getSavedUserLocation() || ODISHA_CITIES[0];
    return inferStateFromLocation(savedLoc) === 'Odisha';
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  // Drawn from the first time it is opened
  const [settingsUsed, setSettingsUsed] = useState(false);
  if (settingsOpen && !settingsUsed) setSettingsUsed(true);
  // Not part of the first file any more; fetched in the first quiet moment, so they still open at once
  useEffect(() => whenQuiet(() => void Promise.all([loadCalendar(), loadSettings()]).catch(() => undefined)), []);
  const [backupOpen, setBackupOpen] = useState(false);
  useAutoBackup();
  const [setupOpen, setSetupOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    applyAppearanceToDocument(loadAppearance());
    const unsubWelcome = entitlementService.onOpenWelcomeModal(() => setWelcomeOpen(true));
    if (isFirstLaunchSetupNeeded()) {
      setSetupOpen(true);
    }
    return unsubWelcome;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const syncFooterState = () => {
      const savedLoc = getSavedUserLocation() || ODISHA_CITIES[0];
      setIsOdishaState(inferStateFromLocation(savedLoc) === 'Odisha');
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, syncFooterState);
    window.addEventListener('storage', syncFooterState);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, syncFooterState);
      window.removeEventListener('storage', syncFooterState);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title =
      language === 'or'
        ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ | DivyaJyoti Vedic Panchang'
        : language === 'hi'
        ? 'दिव्यज्योति वैदिक पंचांग | DivyaJyoti Vedic Panchang'
        : 'DivyaJyoti Vedic Panchang • All-India Almanac';
  }, [language]);
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = (params.get('tab') || '').toLowerCase();
      if (VALID_TABS.includes(tabParam as NavTab)) {
        return tabParam as NavTab;
      }
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (VALID_TABS.includes(hash as NavTab)) {
        return hash as NavTab;
      }
    }
    return 'panjika';
  });

  // No ad when the app opens (owner decision, Dec 2026): a full-screen ad seconds after the
  // Panchang appears interrupts reading, and Google Play discourages unexpected interstitials.
  // Each page places its own quiet strip (core/commerce/adPlaces.ts); other ads open only from the user's own button.

  const scrollPageToTop = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    scrollPageToTop();
  }, [scrollPageToTop]);

  useEffect(() => {
    scrollPageToTop();
    if (typeof window !== 'undefined') {
      const raf = window.requestAnimationFrame(() => scrollPageToTop());
      return () => window.cancelAnimationFrame(raf);
    }
  }, [activeTab, scrollPageToTop]);

  const handleTabChange = useCallback((tab: NavTab) => {
    startTabTransition(() => {
      setActiveTab(tab);
    });
    if (typeof window !== 'undefined') {
      if (window.location.hash.replace('#', '').toLowerCase() !== tab) {
        window.location.hash = tab;
      }
      scrollPageToTop();
    }
  }, [startTabTransition, scrollPageToTop]);

  // Deep-link support: any hash navigation switch tabs live.
  React.useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash.replace('#', '').toLowerCase();
      if (VALID_TABS.includes(h as NavTab)) {
        startTabTransition(() => {
          setActiveTab(h as NavTab);
        });
        scrollPageToTop();
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [startTabTransition, scrollPageToTop]);

  const handleNavigateJataka = useCallback(() => handleTabChange('jataka'), [handleTabChange]);

  // First-time app tour: once, on the Panchang page, after first-launch setup (also once for
  // people updating from an older version). Replayable from Settings.
  const [tourOpen, setTourOpen] = useState(false);
  const tourTimerRef = React.useRef<number | undefined>(undefined);
  const openTourWhenReady = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.clearTimeout(tourTimerRef.current);
    let tries = 0;
    const wait = () => {
      tries += 1;
      // The Panchang page may still be rendering after a tab switch; wait for its date bar.
      if (document.querySelector('[data-testid="panjika-top-controls"]') || tries > 20) setTourOpen(true);
      else tourTimerRef.current = window.setTimeout(wait, 150);
    };
    tourTimerRef.current = window.setTimeout(wait, 350);
  }, []);
  useEffect(() => () => window.clearTimeout(tourTimerRef.current), []);

  useEffect(() => {
    if (setupOpen || settingsOpen || welcomeOpen || tourOpen || activeTab !== 'panjika') return;
    if (isAppTourDone() || isFirstLaunchSetupNeeded()) return;
    const t = window.setTimeout(() => {
      if (!isAppTourDone() && !isFirstLaunchSetupNeeded()) openTourWhenReady();
    }, 700);
    return () => window.clearTimeout(t);
  }, [setupOpen, settingsOpen, welcomeOpen, tourOpen, activeTab, openTourWhenReady]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onReplay = () => {
      setSettingsOpen(false);
      handleTabChange('panjika');
      openTourWhenReady();
    };
    window.addEventListener(START_APP_TOUR_EVENT, onReplay);
    return () => window.removeEventListener(START_APP_TOUR_EVENT, onReplay);
  }, [handleTabChange, openTourWhenReady]);

  const closeTour = useCallback(() => {
    markAppTourDone();
    setTourOpen(false);
  }, []);

  // Daily Horoscope Notification Scheduler (runs cleanly when app opens or minute passes configured alarm time)
  // The Kundali engine is large, so it is loaded only in the minute the note is due.
  const alarmBusyRef = React.useRef(false);
  const checkDailyHoroscopeAlarm = useCallback(() => {
    const due = () => (shouldFireTodayNotification(loadDailyNotifPrefs()) ? loadPrimaryDailyProfile() : null);
    if (alarmBusyRef.current || !due()) return;
    alarmBusyRef.current = true;
    import('./core/jataka/daily_horoscope_service')
      .then(({ buildBriefingFromSavedProfile, fireDailyHoroscopeAlert }) => {
        const profile = due();
        if (!profile) return;
        const { briefing } = buildBriefingFromSavedProfile(profile, new Date());
        const langKey = (language === 'or' || language === 'hi' ? language : 'en') as 'or' | 'hi' | 'en';
        // In the Android app the phone's own note has rung already (dailyReminders.ts).
        setMorningBanner(fireDailyHoroscopeAlert(briefing, profile.nativeName, langKey, { silent: hasNativeReminders() }));
      })
      .catch(() => undefined)
      .finally(() => {
        alarmBusyRef.current = false;
      });
  }, [language]);

  useEffect(() => {
    const timer = setTimeout(() => { checkDailyHoroscopeAlarm(); }, 2200);
    return () => clearTimeout(timer);
  }, [checkDailyHoroscopeAlarm]);

  useVisibilitySafeInterval(() => {
    checkDailyHoroscopeAlarm();
  }, 60000);

  // Measure the fixed top bar height dynamically so content never slips underneath it
  const headerShellRef = React.useRef<HTMLDivElement | null>(null);
  const [headerHeight, setHeaderHeight] = useState<number>(126);

  React.useEffect(() => {
    const el = headerShellRef.current;
    if (!el) return;
    const syncHeight = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) setHeaderHeight(h);
    };
    syncHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Full-screen compass: opened from any page with openCompass()
  const [compassOpen, setCompassOpen] = useState(false);
  useBackToClose(compassOpen, 'djCompass', () => setCompassOpen(false));
  useEffect(() => {
    const open = () => setCompassOpen(true);
    window.addEventListener(OPEN_COMPASS_EVENT, open);
    return () => window.removeEventListener(OPEN_COMPASS_EVENT, open);
  }, []);

  // Print calendar: opened from any page with openPrintStudio()
  const [printOpen, setPrintOpen] = useState(false);
  useBackToClose(printOpen, 'djCalendarPrint', () => setPrintOpen(false));
  useEffect(() => {
    const open = () => setPrintOpen(true);
    window.addEventListener(OPEN_PRINT_STUDIO_EVENT, open);
    return () => window.removeEventListener(OPEN_PRINT_STUDIO_EVENT, open);
  }, []);

  // Wedding card and video maker: opened from any page with openVivahStudio()
  const [vivahOpen, setVivahOpen] = useState(false);
  const [vivahKey, setVivahKey] = useState(0);
  useBackToClose(vivahOpen, 'djVivah', () => setVivahOpen(false));
  useEffect(() => {
    const open = () => {
      setVivahKey((k) => k + 1);
      setVivahOpen(true);
    };
    window.addEventListener(OPEN_VIVAH_STUDIO_EVENT, open);
    return () => window.removeEventListener(OPEN_VIVAH_STUDIO_EVENT, open);
  }, []);

  // Support for the maker of the app (hidden until the owner's UPI ID is set)
  const [supportOpen, setSupportOpen] = useState(false);
  useBackToClose(supportOpen, 'djSupport', () => setSupportOpen(false));
  useEffect(() => {
    const open = () => setSupportOpen(supportReady());
    window.addEventListener(OPEN_SUPPORT_EVENT, open);
    return () => window.removeEventListener(OPEN_SUPPORT_EVENT, open);
  }, []);

  // Family Tithi dates and the vrat / japa journey: opened from any page
  const [tithiYaadOpen, setTithiYaadOpen] = useState(false);
  const [journeyOpen, setJourneyOpen] = useState(false);
  useBackToClose(tithiYaadOpen, 'djTithiYaad', () => setTithiYaadOpen(false));
  useBackToClose(journeyOpen, 'djJourney', () => setJourneyOpen(false));
  useEffect(() => {
    const a = () => setTithiYaadOpen(true);
    const b = () => setJourneyOpen(true);
    window.addEventListener(OPEN_TITHI_YAAD_EVENT, a);
    window.addEventListener(OPEN_JOURNEY_EVENT, b);
    return () => {
      window.removeEventListener(OPEN_TITHI_YAAD_EVENT, a);
      window.removeEventListener(OPEN_JOURNEY_EVENT, b);
    };
  }, []);
  // Android app: keeps the reminders (family dates, morning note) planned ahead
  // Paid while the app was closed, or before it was installed anew: Google Play knows it
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === 'visible') void entitlementService.restoreFromPlay();
    };
    const first = window.setTimeout(look, 4000);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearTimeout(first);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  useDailyReminderSync(language);
  useAlarmPlanSync(activeTab === 'todo', language, formatTime);
  // Android app: today's Panchang on the home screen widget
  useHomeWidgetSync(language, { tTithiFromKey, tNakshatra, formatTime, formatNumber });

  const pageWait = (
    <div className="min-h-[420px] flex flex-col items-center justify-center gap-3 text-dj-muted py-16">
      <div className="w-9 h-9 rounded-full border-2 border-dj-line border-t-dj-accent animate-spin" />
      <span className="text-[0.875rem] font-semibold">
        {language === 'or' ? 'ଖୋଲୁଛି…' : language === 'hi' ? 'खुल रहा है…' : 'Opening…'}
      </span>
    </div>
  );

  return (
    <div
      className="min-h-screen min-h-dvh overflow-x-clip text-slate-100 flex flex-col font-sans bg-dj-bg selection:bg-cosmic-gold selection:text-cosmic-950"
      style={{ paddingBottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + var(--dj-peek-h, 0px) + var(--dj-running-h, 0px))' }}
    >
      {/* Fixed top bar (brand + city + settings). Page switching lives in the bottom navigation. */}
      <div
        ref={headerShellRef}
        data-testid="app-sticky-header"
        className="fixed top-0 left-0 right-0 z-50 w-full overflow-x-hidden print:hidden"
        style={{ transform: 'translateZ(0)', willChange: 'transform', paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <Header activeTab={activeTab} onSelectTab={handleTabChange} onOpenSettings={() => setSettingsOpen(true)} />
      </div>

      {/* Exact flow spacer matching the fixed header height so top content is never overlapped */}
      <div
        aria-hidden="true"
        className="shrink-0 w-full print:hidden"
        style={{ height: `${headerHeight}px` }}
      />

      {/* Main Content Area */}
      {/* dj-legacy-page: pages not yet redesigned keep their dark look even in light themes (see index.css) */}
      <main
        className={`${
          REDESIGNED_TABS.has(activeTab) ? 'dj-page pb-4 md:pb-8' : 'dj-legacy-page pb-16 md:pb-12'
        } flex-1 max-w-[1440px] w-full min-w-0 mx-auto p-3 sm:p-5 md:p-7 relative z-10`}
      >
        {/* A japa or a meditation that runs goes on unseen while another page is open */}
        <SoundPageHost page="mala" activeTab={activeTab}>
          <ErrorBoundary language={language}>
            <Suspense fallback={pageWait}>
              <DigitalMala108 />
            </Suspense>
          </ErrorBoundary>
        </SoundPageHost>
        <SoundPageHost page="meditation" activeTab={activeTab}>
          <ErrorBoundary language={language}>
            <Suspense fallback={pageWait}>
              <CalmStudio />
            </Suspense>
          </ErrorBoundary>
        </SoundPageHost>
        <ErrorBoundary key={activeTab} language={language}>
          <Suspense fallback={pageWait}>
            <TabScrollReset activeTab={activeTab} onReset={scrollPageToTop} />
            {activeTab === 'panjika' && <PanjikaView onNavigate={handleTabChange} />}
            {activeTab === 'calendar' && <OdiaCalendarView onNavigate={handleTabChange} />}
            {activeTab === 'jataka' && <KundaliRenderer onNavigate={handleTabChange} />}
            {activeTab === 'milan' && <MilanMatchView onNavigate={handleTabChange} />}
            {activeTab === 'todo' && <SmartVedicTodo />}
            {activeTab === 'palm' && <AdvancePalmReader onNavigate={handleTabChange} />}
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Saved Kundalis, purchases, plans (when prices are on) and the way to Acharya Studio */}
      <AccountVaultModal
        onNavigateJataka={() => {
          setSettingsOpen(false);
          handleNavigateJataka();
        }}
        onLeave={() => setSettingsOpen(false)}
      />

      {/* My name and photo — opened from Settings */}
      <WelcomeOnboardingModal open={welcomeOpen} onClose={() => setWelcomeOpen(false)} />

      {/* Thumb navigation: Panchang · Calendar · Planner · Kundali · Services */}
      <BottomNav activeTab={activeTab} onSelectTab={handleTabChange} onOpenSettings={() => setSettingsOpen(true)} />

      {/* What the user started and still runs on another page */}
      <RunningBar activeTab={activeTab} onOpen={handleTabChange} />

      {compassOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <FullCompass onClose={() => setCompassOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {printOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <CalendarPrintStudio onClose={() => setPrintOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {vivahOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <VivahInviteStudio key={vivahKey} onClose={() => setVivahOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {supportOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <SupportScreen onClose={() => setSupportOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {tithiYaadOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <TithiYaadScreen onClose={() => setTithiYaadOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {journeyOpen && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <JourneyScreen onClose={() => setJourneyOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* Settings: language, city, colour theme, text size, 3D quality */}
      {settingsUsed && (
        <ErrorBoundary language={language}>
          <Suspense fallback={null}>
            <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
          </Suspense>
        </ErrorBoundary>
      )}

      {/* First launch only: language → state / city */}
      <FirstLaunchSetup open={setupOpen} onDone={() => setSetupOpen(false)} />

      {/* First-time app tour (coach marks), replayable from Settings */}
      <AppTour open={tourOpen} onClose={closeTour} />

      {/* A finished PDF, picture or video waits here for the tap that opens the list of apps */}
      <ShareSheet />

      {/* Something could not be saved (phone full): said once, with "Save again" */}
      <StorageNotice />

      {/* Press and hold anywhere: a magnifying glass */}
      <ZoomLens />

      {/* Opened in another town? Offer that place (location already allowed; saved only on "Yes") */}
      <TravelLocationBanner enabled={!setupOpen && !tourOpen && isAppTourDone()} />

      {/* "Your place is not set" while the saved place is only a stand-in (first launch "Choose later") */}
      <LocationGuessBanner enabled={!setupOpen && !tourOpen && isAppTourDone()} />

      {/* "Kept only on this phone": once, after the first saved Kundali, couple, reading or family date */}
      <BackupHint enabled={!setupOpen && !tourOpen && !settingsOpen && !backupOpen && isAppTourDone()} page={activeTab} onOpen={() => setBackupOpen(true)} />
      <BackupSheet open={backupOpen} onClose={() => setBackupOpen(false)} />

      {/* Mandatory Account Data Gate Triggered Automatically Whenever Guest Buys Paid Plan */}

      {/* Anti-Screenshot Privacy Shield Curtain (Paused until final release via ANTI_SCREENSHOT_LOCK_ENABLED) */}
      {ANTI_SCREENSHOT_LOCK_ENABLED && captureAlertVisible && (
        <div
          data-testid="anti-screenshot-shield"
          onClick={dismissCaptureAlert}
          className="fixed inset-0 z-[130000] bg-[#040612]/96 flex items-center justify-center p-6 text-center print:hidden"
        >
          <div className="max-w-sm w-full rounded-3xl border-2 border-amber-400/60 bg-slate-950 p-6 shadow-2xl space-y-3">
            <div className="text-4xl">🔒</div>
            <h3 className="text-base font-black text-amber-300">
              {language === 'or'
                ? 'ସ୍କ୍ରିନସଟ୍ ସୁରକ୍ଷା ସକ୍ରିୟ'
                : language === 'hi'
                ? 'स्क्रीनशॉट सुरक्षा सक्रिय है'
                : 'Screenshot Protection Active'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {language === 'or'
                ? 'ସୁରକ୍ଷିତ କ୍ୟାଲେଣ୍ଡର ଓ HD ପୋଷ୍ଟର ସୁରକ୍ଷା ପାଇଁ ସ୍କ୍ରିନସଟ୍ ବନ୍ଦ ଅଛି। କ୍ଲିନ୍ A4 PDF ବା HD PNG ପାଇଁ ଡାଉନଲୋଡ଼ / ସେୟାର୍ ବଟନ୍ ବ୍ୟବହାର କରନ୍ତୁ।'
                : language === 'hi'
                ? 'प्रीमियम कैलेंडर व HD पोस्टर की सुरक्षा हेतु स्क्रीनशॉट प्रतिबंधित है। साफ़ A4 PDF या HD PNG पाने के लिए डाउनलोड / शेयर बटन का उपयोग करें।'
                : 'Screen capture is protected to preserve high-DPI artwork. Please use the official Download PDF / HD PNG button to save clean watermark-free files.'}
            </p>
            <button
              type="button"
              onClick={dismissCaptureAlert}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              {language === 'or' ? 'ବୁଝିଲି' : language === 'hi' ? 'ठीक है' : 'Got It'}
            </button>
          </div>
        </div>
      )}

      {/* Daily Morning Rashifala Banner Toast */}
      {morningBanner && (
        <div style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + 1rem)' }} className="fixed right-4 left-4 sm:left-auto z-[9998] max-w-sm rounded-2xl border-2 border-amber-400/70 bg-[#0b1228]/95 p-4 shadow-2xl space-y-2 print:hidden">
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-black text-amber-300">{morningBanner.title}</div>
            <button
              type="button"
              onClick={() => setMorningBanner(null)}
              className="text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
          <p className="text-[11px] text-slate-200 leading-snug">{morningBanner.body}</p>
          <button
            type="button"
            onClick={() => {
              setMorningBanner(null);
              handleTabChange('jataka');
            }}
            className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 py-1.5 text-[11px] font-black text-slate-950 cursor-pointer"
          >
            {language === 'or' ? 'ଆଜିର ସମ୍ପୂର୍ଣ୍ଣ ରାଶିଫଳ ଦେଖନ୍ତୁ →' : language === 'hi' ? 'आज का पूरा राशिफल देखें →' : 'Open My Daily Horoscope →'}
          </button>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <I18nProvider>
      <MainAppContent />
    </I18nProvider>
  );
}

export default App;
