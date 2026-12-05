import React, { useEffect, useState } from 'react';
import { Bell, Box, Check, ChevronRight, Crown, Info, Languages, LocateFixed, MapPin, Palette, Type, UserRound } from 'lucide-react';
import { useI18n, type Language } from '../../localization/i18n';
import { entitlementService } from '../../core/commerce/entitlementService';
import { useCommerce } from '../../core/commerce/useCommerce';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  requestMobileGPSLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { THEMES, TEXT_SIZES, THREE_D_QUALITIES, useAppearance } from '../../core/ui/appearance';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { SacredBellRingtoneModal } from '../common/SacredBellRingtoneModal';
import { BottomSheet } from '../ui/BottomSheet';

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

const RowButton: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({ icon, label, onClick }) => (
  <button
    type="button"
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
  const [appearance, setAppearance] = useAppearance();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);

  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const sync = () => setLocation(getSavedUserLocation());
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
  }, []);

  useEffect(() => {
    if (open) {
      setLocation(getSavedUserLocation());
      setGpsMessage('');
    }
  }, [open]);

  const detectGps = async () => {
    setGpsBusy(true);
    setGpsMessage('');
    try {
      const res = await requestMobileGPSLocation();
      if (res.success) {
        saveUserLocation(res.location);
        setLocation(res.location);
        setPickerOpen(false);
      } else {
        setGpsMessage(pick({
          or: 'GPS ମିଳିଲା ନାହିଁ। ତାଲିକାରୁ ସହର ବାଛନ୍ତୁ।',
          hi: 'GPS नहीं मिला। सूची से शहर चुनें।',
          en: "Couldn't get GPS. Pick your city from the list.",
        }));
      }
    } finally {
      setGpsBusy(false);
    }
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
                {tier === 'free' ? pick({ or: 'ମାଗଣା ପ୍ଲାନ୍', hi: 'फ्री प्लान', en: 'Free plan' }) : tier === 'pro' ? 'PRO' : 'Acharya PRO'}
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
                onClick={() => setPickerOpen(true)}
                className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold cursor-pointer active:scale-95"
              >
                {pick({ or: 'ବଦଳାନ୍ତୁ', hi: 'बदलें', en: 'Change' })}
              </button>
            </div>
            <button
              type="button"
              onClick={detectGps}
              disabled={gpsBusy}
              className="w-full min-h-[3rem] rounded-xl border border-dj-line flex items-center justify-center gap-2 text-base cursor-pointer hover:bg-dj-surface-2 disabled:opacity-60"
            >
              <LocateFixed className="w-5 h-5 text-dj-accent" />
              {gpsBusy
                ? pick({ or: 'ଖୋଜୁଛି…', hi: 'खोज रहे हैं…', en: 'Finding…' })
                : pick({ or: 'GPS ରୁ ସହର ଖୋଜନ୍ତୁ', hi: 'GPS से शहर पता करें', en: 'Use GPS' })}
            </button>
            {gpsMessage && <p className="text-sm text-dj-danger">{gpsMessage}</p>}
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
            icon={<Bell className="w-6 h-6" />}
            label={pick({ or: 'ଘଣ୍ଟି ଓ ରିଙ୍ଗଟୋନ୍', hi: 'घंटी व रिंगटोन', en: 'Bell and ringtones' })}
            onClick={() => {
              onClose();
              setBellOpen(true);
            }}
          />
          <RowButton
            icon={<Crown className="w-6 h-6" />}
            label={pick({ or: 'PRO ଓ ମୋ ଆକାଉଣ୍ଟ', hi: 'PRO व मेरा खाता', en: 'PRO and my account' })}
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: tier === 'free' ? 'plans' : 'vault' });
            }}
          />
          <RowButton
            icon={<Info className="w-6 h-6" />}
            label={pick({ or: 'ପରିଚୟ ଓ ଗୋପନୀୟତା', hi: 'परिचय व गोपनीयता', en: 'About and privacy' })}
            onClick={() => {
              onClose();
              entitlementService.openModal({ tab: 'about' });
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
        onDetectGPS={detectGps}
        isLocatingGPS={gpsBusy}
        mode="full"
      />

      <SacredBellRingtoneModal open={bellOpen} onClose={() => setBellOpen(false)} />
    </>
  );
};
