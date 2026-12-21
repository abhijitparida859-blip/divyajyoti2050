import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, List, LocateFixed, MapPin } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  getRepresentativeLocationForState,
  getSavedUserLocation,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { entitlementService } from '../../core/commerce/entitlementService';
import { markFirstLaunchSetupDone } from '../../core/ui/firstLaunch';
import { DivyaJyotiBrandLogo } from '../common/DivyaJyotiBrandLogo';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { LANGUAGE_OPTIONS, cityLabel } from '../settings/SettingsSheet';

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

/** Two calm steps on first launch: 1) language, 2) state / city. No ads, no sign-in. */
export const FirstLaunchSetup: React.FC<FirstLaunchSetupProps> = ({ open, onDone }) => {
  const { language, setLanguage } = useI18n();
  const pick = (t: Tri) => (language === 'or' ? t.or : language === 'hi' ? t.hi : t.en);
  const [step, setStep] = useState<1 | 2>(1);
  const [location, setLocation] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [pickerOpen, setPickerOpen] = useState(false);
  /** The GPS button opens the picker already finding the position (user confirms the place). */
  const [pickerGps, setPickerGps] = useState(false);

  if (!open || typeof document === 'undefined') return null;

  const phoneOutsideIst = isPhoneOutsideIndianTime();

  const chooseLocation = (loc: OdishaCityLocation) => setLocation(loc);

  const openPicker = (withGps: boolean) => {
    setPickerGps(withGps);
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

  const primaryBtn =
    'w-full min-h-[3.5rem] rounded-2xl bg-dj-accent text-dj-on-accent text-lg font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-50';

  return createPortal(
    <div
      data-testid="dj-first-launch-setup"
      className="fixed inset-0 z-[10050] bg-dj-bg text-dj-text overflow-y-auto print:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <div className="min-h-full max-w-md mx-auto flex flex-col px-5 py-6">
        <div className="flex items-center justify-between min-h-[2.75rem]">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              aria-label={pick({ or: 'ପଛକୁ', hi: 'पीछे', en: 'Back' })}
              className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center hover:bg-dj-surface cursor-pointer"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
          ) : (
            <span />
          )}
          <span className="text-sm text-dj-muted">{step} / 2</span>
        </div>

        {step === 1 ? (
          <>
            <div className="flex flex-col items-center text-center gap-3 mt-4 mb-8">
              <DivyaJyotiBrandLogo size="md" />
              <h1 className="text-2xl font-semibold">
                {pick({ or: 'ଦିବ୍ୟଜ୍ୟୋତିକୁ ସ୍ୱାଗତ', hi: 'दिव्यज्योति में स्वागत है', en: 'Welcome to DivyaJyoti' })}
              </h1>
              <p className="text-base text-dj-muted">
                {pick({ or: 'ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ', hi: 'अपनी भाषा चुनें', en: 'Choose your language' })}
              </p>
            </div>
            <div className="space-y-3" role="radiogroup">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-no-translit="true"
                    onClick={() => setLanguage(opt.id)}
                    className={`w-full min-h-[3.75rem] rounded-2xl border-2 px-5 flex items-center justify-between text-xl cursor-pointer transition-colors ${
                      active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-surface'
                    }`}
                  >
                    <span>{opt.native}</span>
                    {active && <Check className="w-6 h-6 text-dj-accent" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-auto pt-8">
              <button type="button" className={primaryBtn} onClick={() => setStep(2)}>
                {pick({ or: 'ଆଗକୁ', hi: 'आगे बढ़ें', en: 'Next' })}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center text-center gap-3 mt-4 mb-6">
              <span className="w-16 h-16 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center">
                <MapPin className="w-8 h-8" />
              </span>
              <h1 className="text-2xl font-semibold">
                {pick({ or: 'ଆପଣଙ୍କ ସହର', hi: 'आपका शहर', en: 'Your city' })}
              </h1>
              <p className="text-base text-dj-muted">
                {pick({
                  or: 'ସଠିକ୍ ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି ଓ ଆପଣଙ୍କ ରାଜ୍ୟର ପର୍ବ ପାଇଁ',
                  hi: 'सही सूर्योदय, तिथि और आपके राज्य के त्योहारों के लिए',
                  en: "For correct sunrise, tithi and your state's festivals",
                })}
              </p>
            </div>

            {phoneOutsideIst && (
              <p data-testid="first-launch-tz-note" className="mb-4 rounded-2xl border border-dj-info/50 bg-dj-info/10 px-4 py-3 text-sm leading-relaxed">
                {pick({
                  or: 'ଆପଣଙ୍କ ଫୋନ୍‌ର ସମୟ ଭାରତୀୟ ସମୟ ନୁହେଁ। ସୂର୍ଯ୍ୟୋଦୟ ଓ ତିଥି ଆପଣ ବାଛିଥିବା ସ୍ଥାନରୁ ଗଣନା ହେବ, କିନ୍ତୁ ଘଡ଼ି ସମୟ ଭାରତୀୟ ସମୟ (IST) ରେ ଦେଖାଯିବ।',
                  hi: 'आपके फ़ोन का समय भारत का नहीं है। सूर्योदय और तिथि आपकी चुनी जगह से बनेंगे, पर घड़ी का समय भारतीय समय (IST) में दिखेगा।',
                  en: "Your phone is not on Indian time. Sunrise and tithi are worked out for the place you pick, but clock times are shown in Indian time (IST).",
                })}
              </p>
            )}

            {location && (
              <div className="mb-4 rounded-2xl border-2 border-dj-accent bg-dj-accent/10 px-4 py-3 flex items-center gap-3">
                <Check className="w-6 h-6 text-dj-accent shrink-0" />
                <span className="text-lg font-medium">{cityLabel(location, language)}</span>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                data-testid="first-launch-gps-btn"
                onClick={() => openPicker(true)}
                className="w-full min-h-[3.5rem] rounded-2xl border border-dj-line bg-dj-surface flex items-center justify-center gap-2 text-lg cursor-pointer"
              >
                <LocateFixed className="w-6 h-6 text-dj-accent" />
                {pick({ or: 'ମୋର ଏବେର ସ୍ଥାନ (GPS)', hi: 'मेरी अभी की जगह (GPS)', en: 'My current location (GPS)' })}
              </button>
              <button
                type="button"
                onClick={() => openPicker(false)}
                className="w-full min-h-[3.5rem] rounded-2xl border border-dj-line bg-dj-surface flex items-center justify-center gap-2 text-lg cursor-pointer"
              >
                <List className="w-6 h-6 text-dj-accent" />
                {pick({ or: 'ରାଜ୍ୟ ଓ ସହର ବାଛନ୍ତୁ', hi: 'राज्य व शहर चुनें', en: 'Choose state and city' })}
              </button>
            </div>

            <div className="mt-auto pt-8 space-y-2">
              <button type="button" className={primaryBtn} disabled={!location} onClick={() => location && finish(location)}>
                {pick({ or: 'ଆରମ୍ଭ କରନ୍ତୁ', hi: 'शुरू करें', en: 'Start' })}
                <ArrowRight className="w-5 h-5" />
              </button>
              {!location && (
                <button
                  type="button"
                  onClick={skipLocation}
                  className="w-full min-h-[3rem] rounded-2xl text-base text-dj-muted hover:text-dj-text cursor-pointer"
                >
                  {pick({ or: 'ପରେ ବାଛିବି', hi: 'बाद में चुनूँगा', en: 'Choose later' })}
                </button>
              )}
            </div>
          </>
        )}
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
        showCurrent={location != null}
        mode="full"
      />
    </div>,
    document.body
  );
};
