import React, { useEffect, useState } from 'react';
import { ChevronDown, Crown, MapPin, Settings } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { useCommerce } from '../../core/commerce/useCommerce';
import { entitlementService } from '../../core/commerce/entitlementService';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  requestMobileGPSLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { cityLabel } from '../settings/SettingsSheet';
import type { NavTab } from './NavigationBar';

export const PANJIKA_DATE_CHANGED_EVENT = 'divyajyoti-panjika-date-changed';

export interface PanjikaDateSyncDetail {
  dateIso: string;
  tithiNameKey?: string;
  isViewingToday?: boolean;
}

interface HeaderProps {
  activeTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
  onOpenSettings?: () => void;
}

/**
 * Slim top bar: brand, the user's city (tap to change) and Settings.
 * Page switching lives in the bottom navigation (BottomNav).
 */
export const Header: React.FC<HeaderProps> = React.memo(({ onOpenSettings }) => {
  const { language, t } = useI18n();
  useCommerce();
  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => setLocation(getSavedUserLocation());
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const L = (orText: string, hiText: string, enText: string) =>
    language === 'or' ? orText : language === 'hi' ? hiText : enText;

  const tier = entitlementService.getActiveTier();
  const cityText = location ? cityLabel(location, language) : L('ସହର ବାଛନ୍ତୁ', 'शहर चुनें', 'Choose city');

  const detectGps = async () => {
    setGpsBusy(true);
    try {
      const res = await requestMobileGPSLocation();
      if (res.success) {
        saveUserLocation(res.location);
        setLocation(res.location);
        setPickerOpen(false);
      }
    } finally {
      setGpsBusy(false);
    }
  };

  return (
    <>
      <header className="w-full bg-dj-surface text-dj-text border-b border-dj-line px-3 sm:px-5">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5 min-h-[3.75rem] py-1.5">
          <DivyaJyotiBrandLogo size="sm" className="shrink-0" />
          <div className="flex-1 min-w-0">
            <h1 className="text-[0.95rem] sm:text-lg font-semibold leading-tight truncate text-dj-accent">{t('app_name')}</h1>
            <button
              type="button"
              data-testid="header-location-btn"
              onClick={() => setPickerOpen(true)}
              aria-label={L('ସହର ବଦଳାନ୍ତୁ', 'शहर बदलें', 'Change city')}
              className="flex items-center gap-1 max-w-full min-h-[2.5rem] -my-1 pr-2 text-sm text-dj-muted hover:text-dj-text cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0 text-dj-accent" />
              <span className="truncate">{cityText}</span>
              <ChevronDown className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {tier === 'free' && (
            <button
              type="button"
              onClick={() => entitlementService.openModal({ tab: 'plans' })}
              aria-label={L('PRO ପ୍ଲାନ୍', 'PRO प्लान', 'PRO plans')}
              className="shrink-0 inline-flex items-center justify-center gap-1 h-11 min-w-[2.75rem] px-2.5 min-[420px]:px-3 rounded-full bg-dj-accent text-dj-on-accent text-sm font-semibold cursor-pointer active:scale-95"
            >
              <Crown className="w-5 h-5 min-[420px]:w-4 min-[420px]:h-4" />
              <span className="hidden min-[420px]:inline">PRO</span>
            </button>
          )}

          <button
            type="button"
            data-testid="header-settings-btn"
            onClick={onOpenSettings}
            aria-label={L('ସେଟିଂସ୍', 'सेटिंग्स', 'Settings')}
            className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-dj-text hover:bg-dj-surface-2 cursor-pointer active:scale-95"
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </header>

      <AllIndiaLocationPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        language={language}
        currentLocation={location || ODISHA_CITIES[0]}
        onSelectLocation={(loc) => {
          saveUserLocation(loc);
          setLocation(loc);
          setPickerOpen(false);
        }}
        onDetectGPS={detectGps}
        isLocatingGPS={gpsBusy}
        mode="full"
      />
    </>
  );
});
