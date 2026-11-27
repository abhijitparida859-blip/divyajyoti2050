import React, { useEffect, useState } from 'react';
import { useI18n, Language } from '../../localization/i18n';
import { Globe, Crown, Info, Menu } from 'lucide-react';
import { audioSynth } from '../../core/audio/meditation_synthesizer';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { getSavedUserLocation, LOCATION_CHANGED_EVENT } from '../../core/geo/mobileLocationService';
import { inferStateFromLocation, ODISHA_CITIES } from '../../core/panjika/odia_calendar_engine';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { NavDrawer } from './NavDrawer';
import type { NavTab } from './NavigationBar';

interface HeaderProps {
  currentTithi?: string;
  activeTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
}

function computeCurrentTithiKey(): string {
  const savedLoc = getSavedUserLocation();
  const lat = savedLoc?.lat ?? 19.8135; // Default: Srikshetra Puri
  const lon = savedLoc?.lon ?? 85.8312;
  return calculatePanjika(new Date(), lat, lon).tithi.nameKey;
}

export const Header: React.FC<HeaderProps> = React.memo(({ currentTithi, activeTab, onSelectTab }) => {
  const { language, setLanguage, t, tTithiFromKey } = useI18n();
  useCommerce();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [isOdishaState, setIsOdishaState] = useState<boolean>(() => {
    const savedLoc = getSavedUserLocation() || ODISHA_CITIES[0];
    return inferStateFromLocation(savedLoc) === 'Odisha';
  });

  const [liveTithi, setLiveTithi] = useState<string>(() => currentTithi || computeCurrentTithiKey());
  useEffect(() => {
    if (currentTithi) setLiveTithi(currentTithi);
  }, [currentTithi]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const syncHeaderLocation = () => {
      const savedLoc = getSavedUserLocation() || ODISHA_CITIES[0];
      setIsOdishaState(inferStateFromLocation(savedLoc) === 'Odisha');
      if (!currentTithi) {
        const next = computeCurrentTithiKey();
        setLiveTithi((prev) => (prev === next ? prev : next));
      }
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, syncHeaderLocation);
    window.addEventListener('storage', syncHeaderLocation);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, syncHeaderLocation);
      window.removeEventListener('storage', syncHeaderLocation);
    };
  }, [currentTithi]);

  // Isolated lightweight live tithi updater (only updates state if tithi name actually transitions!)
  useVisibilitySafeInterval(() => {
    if (currentTithi) return;
    const next = computeCurrentTithiKey();
    setLiveTithi((prev) => (prev === next ? prev : next));
  }, 60000);

  const handleSelectTab = (tab: NavTab) => {
    if (onSelectTab) {
      onSelectTab(tab);
    } else if (typeof window !== 'undefined') {
      window.location.hash = tab;
    }
  };

  const tier = entitlementService.getActiveTier();
  const proBtnShort =
    tier === 'acharya'
      ? (language === 'or' ? 'ଆଚାର୍ଯ୍ୟ' : language === 'hi' ? 'आचार्य' : 'Acharya')
      : 'PRO';
  const proBtnDesktopSuffix =
    tier === 'free'
      ? (language === 'or' ? ' / ଭଲ୍ଟ' : language === 'hi' ? ' / वॉल्ट' : ' / Vault')
      : '';

  const bellTitle =
    language === 'or'
      ? 'ମନ୍ଦିର ଘଣ୍ଟି ଧ୍ୱନି (୪୩୨ Hz)'
      : language === 'hi'
        ? 'मंदिर घंटी ध्वनि (४३२ Hz)'
        : 'Temple Chime (432Hz)';

  const proTitle =
    language === 'or'
      ? 'PRO ପ୍ଲାନ୍, ପରିବାର ଭଲ୍ଟ ଓ ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ'
      : language === 'hi'
        ? 'PRO प्लान, परिवार वॉल्ट व आचार्य स्टूडियो'
        : 'PRO Plans, Family Vault & Acharya Studio';

  return (
    <>
    <header className="w-full border-b border-cosmic-gold/15 px-2.5 py-2 sm:px-6 sm:py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1.5 sm:gap-2 min-w-0">
        {/* Left 3-Line Menu + Official Logo & Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            title={language === 'or' ? 'ସମସ୍ତ ୯ଟି ସେବା ମେନୁ' : language === 'hi' ? 'सभी ९ सेवाएँ खोलें' : 'All 9 Features Menu'}
            className="p-1.5 sm:p-2 rounded-xl bg-cosmic-900/90 border border-cosmic-gold/30 hover:border-cosmic-gold text-cosmic-gold transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <DivyaJyotiBrandLogo size="sm" className="sm:hidden shrink-0" />
          <DivyaJyotiBrandLogo size="md" className="hidden sm:flex shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[13.5px] sm:text-xl font-bold font-serif tracking-wide bg-gradient-to-r from-cosmic-gold via-yellow-200 to-cosmic-saffron bg-clip-text text-transparent truncate">
              {isOdishaState
                ? t('app_name')
                : language === 'or'
                ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ'
                : language === 'hi'
                ? 'दिव्यज्योति वैदिक पंचांग'
                : 'DivyaJyoti Vedic Panchang'}
            </h1>
            <p className="text-[9px] sm:text-[11px] text-slate-400 font-medium tracking-wider truncate">
              {isOdishaState
                ? t('tagline')
                : language === 'or'
                ? 'ଅଖିଳ ଭାରତୀୟ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ଜ୍ୟୋତିଷ'
                : language === 'hi'
                ? 'अखिल भारतीय वैदिक पंचांग एवं ज्योतिष'
                : 'All-India Vedic Almanac & Astrology'}
            </p>
          </div>
        </div>

        {/* Live Tithi Badge & Global Actions */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 bg-cosmic-900/90 border border-cosmic-gold/30 px-3 py-1 rounded-full text-xs text-cosmic-gold shadow-inner">
            <span className="w-2 h-2 rounded-full bg-cosmic-saffron animate-pulse" />
            <span className="font-semibold">{tTithiFromKey(liveTithi)}</span>
          </div>

          {/* Quick Sound Bell */}
          <button
            type="button"
            onClick={() => audioSynth.playTempleChime(432)}
            title={bellTitle}
            className="hidden sm:inline-flex p-1.5 sm:p-2 rounded-xl bg-cosmic-900/80 border border-cosmic-gold/25 hover:border-cosmic-gold/60 text-cosmic-gold transition-colors shadow-sm active:scale-95 cursor-pointer text-xs sm:text-sm"
          >
            🔔
          </button>

          {/* Compact PRO / Family Vault / Account Trigger */}
          <button
            type="button"
            onClick={() => entitlementService.openModal({ tab: tier === 'free' ? 'plans' : 'vault' })}
            className={`inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-black leading-[1.35] transition-all cursor-pointer shrink-0 active:scale-95 ${
              tier === 'acharya'
                ? 'bg-purple-500/25 border border-purple-400/55 text-purple-100 hover:bg-purple-500/35'
                : tier === 'pro'
                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                : 'bg-gradient-to-r from-cosmic-gold to-amber-400 text-cosmic-950 shadow-md hover:brightness-105'
            }`}
            title={proTitle}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-[1.35] py-[1px]">
              {proBtnShort}
              {proBtnDesktopSuffix && <span className="hidden sm:inline">{proBtnDesktopSuffix}</span>}
            </span>
          </button>

          {/* About & Licenses Trigger (hidden on <640px to prevent mobile brand title truncation; available in Menu & Footer) */}
          <button
            type="button"
            onClick={() => entitlementService.openModal({ tab: 'about' })}
            title={language === 'or' ? 'ପରିଚୟ, ଲାଇସେନ୍ସ ଓ କ୍ରେଡିଟ୍' : language === 'hi' ? 'परिचय, लाइसेंस व क्रेडिट' : 'About, Licenses & Credits'}
            aria-label={language === 'or' ? 'ପରିଚୟ, ଲାଇସେନ୍ସ ଓ କ୍ରେଡିଟ୍' : language === 'hi' ? 'परिचय, लाइसेंस व क्रेडिट' : 'About, Licenses & Credits'}
            className="hidden sm:inline-flex items-center justify-center p-1.5 sm:p-2 rounded-xl bg-cosmic-900/80 border border-cosmic-gold/25 hover:border-cosmic-gold/60 text-cosmic-gold transition-colors shadow-sm active:scale-95 cursor-pointer shrink-0"
          >
            <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative flex items-center bg-cosmic-900/80 border border-cosmic-gold/30 rounded-xl px-1.5 sm:px-2.5 py-1.5 text-xs text-slate-200 hover:border-cosmic-gold/60 transition-colors">
            <Globe className="hidden sm:block w-3.5 h-3.5 mr-1 text-cosmic-gold shrink-0" />
            <select
              value={language}
              aria-label="Language"
              data-no-translit="true"
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-[11px] sm:text-xs text-slate-100 focus:outline-none cursor-pointer max-w-[76px] sm:max-w-none"
            >
              <option value="en" className="bg-cosmic-950 text-slate-200">English</option>
              <option value="hi" className="bg-cosmic-950 text-slate-200">हिन्दी</option>
              <option value="or" className="bg-cosmic-950 text-slate-200">ଓଡ଼ିଆ</option>
            </select>
          </div>
        </div>
      </div>
    </header>
    <NavDrawer
      open={drawerOpen}
      onClose={() => setDrawerOpen(false)}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      isOdishaState={isOdishaState}
    />
    </>
  );
});
