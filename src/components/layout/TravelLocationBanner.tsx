import React, { useEffect, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { useI18n } from '../../localization/i18n';
import { LOCATION_CHANGED_EVENT, getSavedUserLocation, saveUserLocation } from '../../core/geo/mobileLocationService';
import { checkForTravel, dismissTravel, type TravelSuggestion } from '../../core/geo/travelCheck';
import { formatDistanceKm } from '../calendar/LocationGpsCard';

interface Props {
  /** False during first-launch setup and the app tour: the check waits until they are done. */
  enabled: boolean;
}

/** Waits a moment after opening so the first screen paints first. */
const START_DELAY_MS = 3500;

/**
 * "Looks like you are in X now — show the Panchang for X?"
 * Runs the quiet travel check when the app opens and when it comes back to the screen.
 * Never asks for permission and never saves without the user's "Yes".
 */
export const TravelLocationBanner: React.FC<Props> = ({ enabled }) => {
  const { language } = useI18n();
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const [offer, setOffer] = useState<TravelSuggestion | null>(null);
  const running = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    let cancelled = false;
    const run = async () => {
      if (running.current || document.visibilityState === 'hidden') return;
      running.current = true;
      try {
        const saved = getSavedUserLocation();
        const found = await checkForTravel({ saved });
        // The place may have been changed while the phone was looking: then this offer is old.
        const now = getSavedUserLocation();
        const same = saved?.lat === now?.lat && saved?.lon === now?.lon;
        if (!cancelled && found && same) setOffer(found);
      } finally {
        running.current = false;
      }
    };
    const timer = window.setTimeout(run, START_DELAY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void run();
    };
    const onPlaceChanged = () => setOffer(null);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(LOCATION_CHANGED_EVENT, onPlaceChanged);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(LOCATION_CHANGED_EVENT, onPlaceChanged);
    };
  }, [enabled]);

  if (!offer) return null;

  const { place } = offer.result;
  const name = place.name[language].split(' (')[0];
  const district = place.district?.[language]?.split(' (')[0];
  const area = [district, place.state[language]].filter((v, i, a) => v && a.indexOf(v) === i).join(', ');

  const accept = () => {
    saveUserLocation(offer.result.location);
    setOffer(null);
  };
  const decline = () => {
    dismissTravel(place.id);
    setOffer(null);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      data-testid="travel-location-banner"
      style={{ bottom: 'calc(var(--dj-bottom-nav-h, 4.5rem) + var(--dj-peek-h, 0px) + 0.75rem)' }}
      className="dj-page dj-float-note fixed inset-x-3 z-[9990] mx-auto max-w-md rounded-2xl border border-dj-accent/50 bg-dj-surface text-dj-text p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.35)] dj-gloss print:hidden"
    >
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-11 h-11 rounded-full bg-dj-accent/15 text-dj-accent flex items-center justify-center">
          <MapPin className="w-6 h-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] text-dj-muted leading-snug">
            {L('ଆପଣ ଏବେ ଏଠାରେ ଥିବା ପରି ଲାଗୁଛି', 'लगता है आप अभी यहाँ हैं', 'Looks like you are here now')}
          </p>
          <p className="text-base font-semibold leading-snug break-words">{name}</p>
          <p className="text-[0.8125rem] text-dj-muted leading-snug">
            {area} • {L(
              `ସେଭ୍ ସ୍ଥାନରୁ ${formatDistanceKm(offer.awayKm, 'or')} ଦୂର`,
              `सेव जगह से ${formatDistanceKm(offer.awayKm, 'hi')} दूर`,
              `${formatDistanceKm(offer.awayKm, 'en')} from your saved place`
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={decline}
          aria-label={L('ବନ୍ଦ', 'बंद करें', 'Close')}
          className="shrink-0 -mr-1 -mt-1 w-11 h-11 rounded-full flex items-center justify-center text-dj-muted hover:bg-dj-surface-2 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <p className="mt-2 text-sm leading-snug">
        {L('ପଞ୍ଚାଙ୍ଗ ଓ ସମୟ ଏହି ସ୍ଥାନର ଦେଖାଇବୁ?', 'पंचांग और समय इसी जगह के दिखाएँ?', 'Show the Panchang and times for this place?')}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="travel-location-no"
          onClick={decline}
          className="min-h-[2.75rem] rounded-xl border border-dj-line text-sm font-semibold cursor-pointer hover:bg-dj-surface-2"
        >
          {L('ନା, ପୁରୁଣା ରଖନ୍ତୁ', 'नहीं, पुरानी रखें', 'No, keep it')}
        </button>
        <button
          type="button"
          data-testid="travel-location-yes"
          onClick={accept}
          className="min-h-[2.75rem] rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold cursor-pointer active:scale-95"
        >
          {L('ହଁ, ବଦଳାନ୍ତୁ', 'हाँ, बदलें', 'Yes, switch')}
        </button>
      </div>
    </div>
  );
};
