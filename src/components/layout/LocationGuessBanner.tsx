import React, { useEffect, useState } from 'react';
import { LocateFixed, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import {
  LOCATION_CHANGED_EVENT,
  getSavedUserLocation,
  isSavedLocationGuess,
  saveUserLocation,
} from '../../core/geo/mobileLocationService';
import { ODISHA_CITIES, type OdishaCityLocation } from '../../core/panjika/odia_calendar_engine';
import { AllIndiaLocationPickerModal } from '../calendar/AllIndiaLocationPickerModal';
import { cityLabel } from '../settings/placeAndLanguage';

interface Props {
  /** False during first-launch setup and the app tour. */
  enabled: boolean;
}

/**
 * "Your place is not set yet — the Panchang is showing <city>." Shown while the saved place is
 * only a stand-in (first launch "Choose later", or a tradition of another state). One tap opens
 * the place picker (GPS / search / district). Closing it hides it until the app opens again.
 */
export const LocationGuessBanner: React.FC<Props> = ({ enabled }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [guess, setGuess] = useState<boolean>(() => isSavedLocationGuess());
  const [loc, setLoc] = useState<OdishaCityLocation | null>(() => getSavedUserLocation());
  const [closed, setClosed] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => {
      setGuess(isSavedLocationGuess());
      setLoc(getSavedUserLocation());
    };
    sync();
    window.addEventListener(LOCATION_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!enabled || !guess || !loc) return null;

  return (
    <>
      {!closed && (
        <div
          role="status"
          data-testid="location-guess-banner"
          style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + var(--dj-peek-h, 0px) + 0.75rem)' }}
          className="dj-page dj-float-note fixed inset-x-3 z-[9989] mx-auto max-w-md rounded-2xl border border-dj-accent/60 bg-dj-surface text-dj-text p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.35)] print:hidden"
        >
          <div className="flex items-start gap-3">
            <span className="shrink-0 w-11 h-11 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center">
              <LocateFixed className="w-6 h-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-snug">
                {L('ଆପଣଙ୍କ ସ୍ଥାନ ଏଯାଏଁ ବଛା ହୋଇନାହିଁ', 'आपकी जगह अभी तय नहीं है', 'Your place is not set yet')}
              </p>
              <p className="text-[0.8125rem] text-dj-muted leading-snug">
                {L(
                  `ପଞ୍ଚାଙ୍ଗ ଏବେ ${cityLabel(loc, 'or')} ଅନୁସାରେ ଦେଖାଉଛି। ସଠିକ୍ ସୂର୍ଯ୍ୟୋଦୟ ଓ ମୁହୂର୍ତ୍ତ ପାଇଁ ନିଜ ସ୍ଥାନ ବାଛନ୍ତୁ।`,
                  `पंचांग अभी ${cityLabel(loc, 'hi')} के हिसाब से दिख रहा है। सही सूर्योदय और मुहूर्त के लिए अपनी जगह चुनें।`,
                  `The Panchang is showing ${cityLabel(loc, 'en')} for now. Pick your own place for correct sunrise and muhurta.`
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setClosed(true)}
              aria-label={L('ବନ୍ଦ', 'बंद करें', 'Close')}
              className="shrink-0 -mr-1 -mt-1 w-11 h-11 rounded-full flex items-center justify-center text-dj-muted hover:bg-dj-surface-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <button
            type="button"
            data-testid="location-guess-pick"
            onClick={() => setPickerOpen(true)}
            className="mt-3 w-full min-h-[2.75rem] rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <LocateFixed className="w-4 h-4" />
            {L('ନିଜ ସ୍ଥାନ ବାଛନ୍ତୁ', 'अपनी जगह चुनें', 'Pick my place')}
          </button>
        </div>
      )}
      <AllIndiaLocationPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        language={language}
        currentLocation={loc || ODISHA_CITIES[0]}
        onSelectLocation={(picked) => {
          saveUserLocation(picked);
          setPickerOpen(false);
        }}
        showCurrent={false}
        mode="full"
      />
    </>
  );
};
