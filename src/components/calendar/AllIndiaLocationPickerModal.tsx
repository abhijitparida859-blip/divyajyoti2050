import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildDistrictLocationId,
  formatCityWithState,
  getStateTrilingualName,
  inferStateFromLocation,
  type OdishaCityLocation,
} from '../../core/panjika/odia_calendar_engine';
import type { PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  OFFICIAL_TOTAL_DISTRICTS_COUNT,
  getAllIndiaStatesSync,
  getDistrictsForStateSync,
  getStateTrilingualLabelSync,
  normalizeGeoDigits,
  getPlacesInDistrictAsync,
  type DistrictPlaceEntry,
  type GeoTrilingualLabel,
  type IndiaDistrictCentroid,
} from '../../core/geo/indiaOfflineSearch';
import { getRepresentativeLocationForState } from '../../core/geo/mobileLocationService';
import { locateMe, type LocateSuccess } from '../../core/geo/deviceLocation';
import { PLACE_SEARCH_ROWS, searchPlacesSmartAsync, type PlaceHit } from '../../core/geo/placeSearch';
import { MANY_PLACES_TEXT } from '../../core/geo/birthPlace';
import { getLocationAccess } from '../../core/geo/locationAccess';
import { useBackToClose } from '../../core/ui/useBackToClose';
import { LocationGpsCard, localDigits, type GpsCardState } from './LocationGpsCard';
import { DistrictPlacesStep } from './DistrictPlacesStep';
import { MapPin, Search, X, CheckCircle2, ChevronRight } from 'lucide-react';

interface AllIndiaLocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  language: 'or' | 'hi' | 'en';
  currentLocation: OdishaCityLocation;
  onSelectLocation: (loc: OdishaCityLocation) => void;
  /** Shows the "Use my current location" (phone GPS) card. Default true. */
  allowGps?: boolean;
  /** Starts finding the GPS position as soon as the picker opens. */
  startWithGps?: boolean;
  /** 'pin': focused 6-digit PIN Code lookup modal (when State & District dropdowns are already visible outside). 'full': includes 36-State & 778-District browser. */
  mode?: 'full' | 'pin';
  /** Shows the "Now: …" line. Off on first launch while the user has not chosen a place yet. */
  showCurrent?: boolean;
  /** Opens with the search box ready to type, or at the state and district list. */
  startAt?: 'search' | 'states';
  /** Class that sets its own dj-* colours (first launch: the morning colours of the welcome). */
  skin?: string;
}

/**
 * Place picker used across the app (top-bar city chip, Settings, first launch, Calendar…).
 * Phone-first sheet: 1) use my GPS location (confirmed before saving), 2) offline search by
 * town / village / PIN, 3) state → district → every PIN area and village of that district,
 * each with its own coordinates. Everything is matched on the device.
 */
export const AllIndiaLocationPickerModal: React.FC<AllIndiaLocationPickerModalProps> = ({
  open,
  onClose,
  language,
  currentLocation,
  onSelectLocation,
  allowGps = true,
  startWithGps = false,
  mode = 'full',
  showCurrent = true,
  startAt,
  skin = '',
}) => {
  const isPinOnly = mode === 'pin';
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const statesList: GeoTrilingualLabel[] = useMemo(() => getAllIndiaStatesSync(), []);

  const [query, setQuery] = useState<string>('');
  const [selectedStateEn, setSelectedStateEn] = useState<string>(() => {
    const inferred = inferStateFromLocation(currentLocation);
    return statesList.some((s) => s.en === inferred) ? inferred : 'Odisha';
  });
  const [searchResults, setSearchResults] = useState<PlaceHit[]>([]);
  const [didYouMean, setDidYouMean] = useState<string | undefined>(undefined);
  /** More places have the typed name than the list shows. */
  const [manyPlaces, setManyPlaces] = useState(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [gps, setGps] = useState<GpsCardState>({ phase: 'idle' });
  const [coarseOnly, setCoarseOnly] = useState(false);
  const gpsRun = useRef(0);
  // District screen: the places inside one district (null = the district list).
  const [pickedDistrict, setPickedDistrict] = useState<IndiaDistrictCentroid | null>(null);
  const [districtPlaces, setDistrictPlaces] = useState<DistrictPlaceEntry[] | null>(null);
  const [districtQuery, setDistrictQuery] = useState('');

  useBackToClose(open, 'djPlacePicker', onClose);
  useBackToClose(open && pickedDistrict != null, 'djPlaceDistrict', () => setPickedDistrict(null));

  useEffect(() => {
    if (!pickedDistrict) {
      setDistrictPlaces(null);
      return;
    }
    let cancelled = false;
    setDistrictPlaces(null);
    setDistrictQuery('');
    getPlacesInDistrictAsync(pickedDistrict.stateEn, pickedDistrict.en)
      .then((list) => {
        if (!cancelled) setDistrictPlaces(list);
      })
      .catch(() => {
        if (!cancelled) setDistrictPlaces([]);
      });
    return () => {
      cancelled = true;
    };
  }, [pickedDistrict]);

  const startGps = useCallback(() => {
    const run = ++gpsRun.current;
    setGps({ phase: 'locating' });
    // Phone Location switched off: say so at once instead of waiting for GPS to time out.
    getLocationAccess()
      .catch(() => 'unknown' as const)
      .then((access) => {
        if (gpsRun.current !== run) return null;
        setCoarseOnly(access === 'coarse');
        if (access === 'off') {
          setGps({ phase: 'failed', reason: 'unavailable' });
          return null;
        }
        return locateMe();
      })
      .then((res) => {
        if (!res || gpsRun.current !== run) return;
        setGps(res.ok ? { phase: 'found', result: res } : { phase: 'failed', reason: res.reason });
      })
      .catch(() => {
        if (gpsRun.current === run) setGps({ phase: 'failed', reason: 'unavailable' });
      });
  }, []);

  const cancelGps = useCallback(() => {
    gpsRun.current++;
    setGps({ phase: 'idle' });
  }, []);

  // Fresh picker each time it opens (and stop any GPS request when it closes).
  useEffect(() => {
    gpsRun.current++;
    if (!open) return;
    setQuery('');
    setSearchResults([]);
    setDidYouMean(undefined);
    setPickedDistrict(null);
    const inferred = inferStateFromLocation(currentLocation);
    setSelectedStateEn(statesList.some((s) => s.en === inferred) ? inferred : 'Odisha');
    if (allowGps && startWithGps) startGps();
    else setGps({ phase: 'idle' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const searchRef = useRef<HTMLInputElement | null>(null);
  const statesRef = useRef<HTMLLabelElement | null>(null);
  useEffect(() => {
    if (!open || !startAt) return;
    if (startAt === 'search') searchRef.current?.focus({ preventScroll: true });
    else statesRef.current?.scrollIntoView({ block: 'start' });
  }, [open, startAt]);

  const districts: IndiaDistrictCentroid[] = useMemo(
    () => getDistrictsForStateSync(selectedStateEn),
    [selectedStateEn]
  );

  // Lock page scroll while open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Villages of one name are listed nearest to the place in use first (none in use yet: no order).
  const nearLat = showCurrent ? currentLocation.lat : null;
  const nearLon = showCurrent ? currentLocation.lon : null;
  const nearPoint = useMemo(() => (nearLat != null && nearLon != null ? { lat: nearLat, lon: nearLon } : undefined), [nearLat, nearLon]);

  // Offline search (instant on a full 6-digit PIN, 90 ms debounce otherwise)
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q || (isPinOnly && q.length < 2)) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    let cancelled = false;
    setIsSearching(true);
    const delayMs = /^[0-9୦-୯०-९]{6}$/.test(q) ? 0 : 90;
    const timer = setTimeout(() => {
      searchPlacesSmartAsync(q, PLACE_SEARCH_ROWS, nearPoint)
        .then((res) => {
          if (cancelled) return;
          setSearchResults(res.hits);
          setManyPlaces(Boolean(res.more));
          setDidYouMean(res.didYouMean);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, delayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, isPinOnly, nearPoint]);

  if (!open) return null;

  const selectedStateObj =
    statesList.find((s) => s.en === selectedStateEn) || getStateTrilingualLabelSync(selectedStateEn);

  const currentActiveStateLabel = getStateTrilingualName(inferStateFromLocation(currentLocation));
  const currentActiveDisplay = formatCityWithState(
    currentLocation[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'],
    currentActiveStateLabel[language]
  );

  const choose = (loc: OdishaCityLocation) => {
    gpsRun.current++;
    onSelectLocation(loc);
    onClose();
  };

  const handleConfirmGps = (result: LocateSuccess) => choose(result.location);

  const handleApplyWholeState = (stateEn: string) => choose(getRepresentativeLocationForState(stateEn));

  const handleChooseDistrict = (dist: IndiaDistrictCentroid) => {
    setPickedDistrict(dist);
  };

  const handleUseWholeDistrict = (dist: IndiaDistrictCentroid) => {
    const stObj = getStateTrilingualLabelSync(dist.stateEn);
    const isSameStateName = dist.en.trim().toLowerCase() === stObj.en.trim().toLowerCase();
    choose({
      id: buildDistrictLocationId(dist.stateEn, dist.en),
      nameOr: isSameStateName ? dist.or : `${dist.or} (${stObj.or})`,
      nameHi: isSameStateName ? dist.hi : `${dist.hi} (${stObj.hi})`,
      nameEn: isSameStateName ? dist.en : `${dist.en} (${stObj.en})`,
      lat: dist.lat,
      lon: dist.lon,
      districtOr: dist.or,
      stateEn: dist.stateEn,
    });
  };

  const handleChooseSearchPlace = (place: PlaceLocation) => {
    const pinSuffixOr = place.pincode ? ` • ${localDigits(place.pincode, 'or')}` : '';
    const pinSuffixHi = place.pincode ? ` • ${localDigits(place.pincode, 'hi')}` : '';
    const pinSuffixEn = place.pincode ? ` • PIN ${place.pincode}` : '';
    const nameLower = place.name.en.trim().toLowerCase();
    const hasDistinctDistrict = Boolean(place.district && place.district.en.trim().toLowerCase() !== nameLower);
    const hasDistinctState = Boolean(
      place.state?.en &&
        place.state.en.trim().toLowerCase() !== nameLower &&
        (!place.district || place.state.en.trim().toLowerCase() !== place.district.en.trim().toLowerCase())
    );

    const formatPlaceLabel = (lang: 'or' | 'hi' | 'en', suffix: string): string => {
      const base = place.name[lang];
      const stName = place.state?.[lang] || '';
      if (hasDistinctDistrict && place.district) {
        const distPart = `${base} (${place.district[lang]})`;
        return hasDistinctState && stName ? `${distPart}, ${stName}${suffix}` : `${distPart}${suffix}`;
      }
      if (hasDistinctState && stName) return `${base} (${stName})${suffix}`;
      return `${base}${suffix}`;
    };

    choose({
      id: place.id,
      nameOr: formatPlaceLabel('or', pinSuffixOr),
      nameHi: formatPlaceLabel('hi', pinSuffixHi),
      nameEn: formatPlaceLabel('en', pinSuffixEn),
      lat: place.latitude,
      lon: place.longitude,
      districtOr: place.district?.or || place.state.or,
      stateEn: place.state.en,
    });
  };

  const hasQuery = Boolean(query.trim()) && (!isPinOnly || query.trim().length >= 2);
  const title = isPinOnly
    ? L('୬-ଅଙ୍କ PIN ଦ୍ୱାରା ସ୍ଥାନ ବାଛନ୍ତୁ', '६-अंक पिनकोड से जगह चुनें', 'Find your place by PIN code')
    : L('ନିଜ ସ୍ଥାନ ବାଛନ୍ତୁ', 'अपनी जगह चुनें', 'Choose your place');

  const dialogNode = (
    <div
      className={`${skin} fixed inset-0 z-[99998] bg-black/60 flex items-end sm:items-center justify-center sm:p-4 print:hidden`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          isPinOnly
            ? L('ପିନ୍ କୋଡ୍ ସ୍ଥାନ ଚୟନ', 'पिनकोड स्थान चयन', 'PIN Code Location Picker')
            : L('ସର୍ବଭାରତୀୟ ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ଚୟନ', 'अखिल भारतीय राज्य व ज़िला चयन', 'All-India State and District Location Picker')
        }
        data-testid="location-picker"
        className={`w-full ${isPinOnly ? 'sm:max-w-lg' : 'sm:max-w-2xl'} max-h-[92dvh] sm:max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-dj-bg text-dj-text border border-dj-line shadow-2xl overflow-hidden`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Title */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-5 pt-3 pb-2">
          <div className="min-w-0 pt-1">
            <h2 className="text-lg font-semibold leading-snug">{title}</h2>
            <p className="text-[0.8125rem] text-dj-muted leading-snug">
              {L(
                'ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି ଓ ମୁହୂର୍ତ୍ତ ଏହି ସ୍ଥାନରୁ ଗଣନା ହୁଏ',
                'सूर्योदय, तिथि और मुहूर्त इसी जगह से बनते हैं',
                'Sunrise, tithi and muhurta are worked out for this place'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
            className="shrink-0 w-11 h-11 -mr-2 rounded-full flex items-center justify-center text-dj-muted hover:bg-dj-surface active:scale-95 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pb-4 space-y-3">
          {allowGps && (
            <LocationGpsCard
              language={language}
              state={gps}
              onStart={startGps}
              onCancel={cancelGps}
              onConfirm={handleConfirmGps}
              coarseOnly={coarseOnly}
            />
          )}

          {showCurrent && (
          <p className="flex items-start gap-1.5 text-[0.8125rem] text-dj-muted">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-dj-good" />
            <span className="min-w-0">
              {L('ଏବେ:', 'अभी:', 'Now:')} <strong className="text-dj-text font-semibold">{currentActiveDisplay}</strong>
            </span>
          </p>
          )}

          {/* Search */}
          <form
            className="flex items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const q = query.trim();
              if (!q) return;
              const isExactSixDigitPin = /^[0-9୦-୯०-९]{6}$/.test(q);
              setIsSearching(true);
              try {
                const res = await searchPlacesSmartAsync(q, PLACE_SEARCH_ROWS, nearPoint);
                setSearchResults(res.hits);
                setManyPlaces(Boolean(res.more));
                setDidYouMean(res.didYouMean);
                // One clear answer is chosen at once. A PIN lists its villages: the user picks one,
                // because one PIN can cover 20+ villages several km apart.
                if (res.hits.length === 1 && !isExactSixDigitPin) {
                  handleChooseSearchPlace(res.hits[0].place);
                }
              } finally {
                setIsSearching(false);
              }
            }}
          >
            <label className="relative flex-1">
              <span className="sr-only">{L('ସ୍ଥାନ ଖୋଜନ୍ତୁ', 'जगह खोजें', 'Search a place')}</span>
              <Search className="w-5 h-5 text-dj-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                data-testid={isPinOnly ? 'pin-modal-input' : 'location-modal-search-input'}
                inputMode={isPinOnly ? 'numeric' : 'text'}
                enterKeyHint="search"
                maxLength={isPinOnly ? 6 : 80}
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(isPinOnly ? val.replace(/[^0-9୦-୯०-९]/g, '').slice(0, 6) : val);
                }}
                placeholder={
                  isPinOnly
                    ? L('୬-ଅଙ୍କ PIN (ଯଥା ୭୫୧୦୦୧)', '६ अंकों का पिनकोड (जैसे ७५१००१)', '6-digit PIN (e.g. 751001)')
                    : L('ସହର, ଗାଁ, ଜିଲ୍ଲା କିମ୍ବା PIN ଖୋଜନ୍ତୁ', 'शहर, गाँव, ज़िला या पिनकोड खोजें', 'Search town, village, district or PIN')
                }
                className="w-full min-h-[3rem] pl-10 pr-11 rounded-2xl bg-dj-surface border border-dj-line focus:border-dj-accent focus:outline-none text-base text-dj-text placeholder:text-dj-muted"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={L('ଖାଲି କରନ୍ତୁ', 'मिटाएँ', 'Clear')}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-dj-muted hover:text-dj-text cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>
            {isPinOnly && (
              <button
                type="submit"
                data-testid="pin-modal-submit-btn"
                disabled={query.trim().length < 2}
                className="min-h-[3rem] px-4 rounded-2xl bg-dj-accent text-dj-on-accent font-semibold text-sm disabled:opacity-45 cursor-pointer shrink-0"
              >
                {L('ଖୋଜନ୍ତୁ', 'खोजें', 'Find')}
              </button>
            )}
          </form>

          {hasQuery ? (
            <div data-testid="location-search-results" className="space-y-1.5">
              {isSearching ? (
                <p className="text-center py-6 text-sm text-dj-muted">{L('ଖୋଜୁଛି…', 'खोज रहे हैं…', 'Searching…')}</p>
              ) : searchResults.length > 0 ? (
                <>
                {didYouMean && (
                  <p data-testid="location-did-you-mean" className="text-sm px-1">
                    {L('ଆପଣ କ’ଣ ଏହା ଖୋଜୁଛନ୍ତି:', 'क्या आपका मतलब:', 'Did you mean:')}{' '}
                    <button type="button" className="font-semibold text-dj-accent underline cursor-pointer" onClick={() => setQuery(didYouMean)}>
                      {searchResults.find((h) => h.place.name.en.toLowerCase() === didYouMean.toLowerCase())?.place.name[language] || didYouMean}
                    </button>
                  </p>
                )}
                {/^[1-9][0-9]{5}$/.test(normalizeGeoDigits(query.trim())) && (
                  <p className="text-[0.8125rem] text-dj-muted px-1">
                    {L(
                      `PIN ${localDigits(query.trim(), 'or')} ରେ ଏହି ଡାକଘର / ଗାଁ ଅଛି — ନିଜ ଗାଁ ବାଛନ୍ତୁ:`,
                      `पिन ${localDigits(query.trim(), 'hi')} में ये डाकघर / गाँव हैं — अपना गाँव चुनें:`,
                      `PIN ${query.trim()} covers these post offices / villages — pick yours:`
                    )}
                  </p>
                )}
                {searchResults.map(({ place, precision }) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => handleChooseSearchPlace(place)}
                    className="w-full text-left min-h-[3rem] px-3 py-2 rounded-xl bg-dj-surface hover:bg-dj-surface-2 border border-dj-line flex items-center gap-3 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 shrink-0 text-dj-accent" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[0.9375rem] font-semibold truncate">{place.name[language]}</span>
                      <span className="block text-[0.75rem] text-dj-muted truncate">
                        {Array.from(
                          new Set(
                            [
                              place.district?.[language],
                              place.state[language],
                              place.pincode ? `${L('ପିନ୍', 'पिन', 'PIN')} ${localDigits(place.pincode, language)}` : undefined,
                            ].filter((v): v is string => Boolean(v))
                          )
                        ).join(' • ')}
                      </span>
                    </span>
                    {precision && (
                      <span
                        className={`shrink-0 text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full border ${
                          precision === 'exact' ? 'text-dj-good border-dj-good/40' : 'text-dj-muted border-dj-line'
                        }`}
                      >
                        {precision === 'exact'
                          ? L('ସଠିକ୍', 'सटीक', 'Exact')
                          : precision === 'pin'
                          ? L('PIN କେନ୍ଦ୍ର', 'पिन केंद्र', 'PIN centre')
                          : L('ଜିଲ୍ଲା କେନ୍ଦ୍ର', 'ज़िला केंद्र', 'District centre')}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" />
                  </button>
                ))}
                {manyPlaces && (
                  <p data-testid="location-many-places" className="px-1 pt-1 text-[0.8125rem] leading-snug text-dj-muted">
                    {MANY_PLACES_TEXT[language]}
                  </p>
                )}
                </>
              ) : (
                <p className="text-center py-6 text-sm text-dj-muted">
                  {isPinOnly
                    ? L(
                        `PIN "${query}" ମିଳିଲା ନାହିଁ — ଠିକ୍ ୬-ଅଙ୍କ PIN ଦିଅନ୍ତୁ।`,
                        `पिनकोड "${query}" नहीं मिला — सही ६ अंकों का पिनकोड डालें।`,
                        `PIN "${query}" not found — please check the 6 digits.`
                      )
                    : L(
                        'କୌଣସି ସ୍ଥାନ ମିଳିଲା ନାହିଁ — ଇଂରାଜୀ ବନାନ କିମ୍ବା PIN ଚେଷ୍ଟା କରନ୍ତୁ।',
                        'कोई जगह नहीं मिली — अंग्रेज़ी नाम या पिनकोड लिखकर देखें।',
                        'No place found — try another spelling or a PIN code.'
                      )}
                </p>
              )}
            </div>
          ) : isPinOnly ? (
            <p className="text-sm text-dj-muted leading-relaxed px-1">
              {L(
                'ନିଜ ଗାଁ ବା ପୋଷ୍ଟ ଅଫିସ୍‌ର PIN ଲେଖନ୍ତୁ — ରାଜ୍ୟ, ଜିଲ୍ଲା ଓ ସଠିକ୍ ସୂର୍ଯ୍ୟୋଦୟ ନିଜେ ସେଟ୍ ହେବ।',
                'अपने गाँव या डाकघर का पिनकोड लिखें — राज्य, ज़िला और सही सूर्योदय अपने आप सेट हो जाएगा।',
                'Type your village or post-office PIN — state, district and exact sunrise are set for you.'
              )}
            </p>
          ) : pickedDistrict ? (
            <DistrictPlacesStep
              language={language}
              district={pickedDistrict}
              stateLabel={getStateTrilingualLabelSync(pickedDistrict.stateEn)}
              places={districtPlaces}
              query={districtQuery}
              onQuery={setDistrictQuery}
              onBack={() => setPickedDistrict(null)}
              onUseWholeDistrict={() => handleUseWholeDistrict(pickedDistrict)}
              onChoose={handleChooseSearchPlace}
            />
          ) : (
            <div className="space-y-3">
              <label ref={statesRef} className="block">
                <span className="block text-sm font-semibold mb-1">
                  {L('ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ', 'राज्य / केंद्र शासित प्रदेश', 'State / Union Territory')}
                </span>
                <select
                  data-testid="modal-states-list"
                  value={selectedStateEn}
                  onChange={(e) => setSelectedStateEn(e.target.value)}
                  className="w-full min-h-[3rem] px-3 rounded-2xl bg-dj-surface border border-dj-line focus:border-dj-accent focus:outline-none text-base text-dj-text cursor-pointer"
                >
                  {statesList.map((st) => (
                    <option key={st.en} value={st.en}>
                      {st[language]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {L(
                    `${selectedStateObj.or} ର ଜିଲ୍ଲା (${localDigits(districts.length, 'or')})`,
                    `${selectedStateObj.hi} के ज़िले (${localDigits(districts.length, 'hi')})`,
                    `Districts of ${selectedStateObj.en} (${districts.length})`
                  )}
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {districts.map((d) => (
                  <button
                    key={`${d.stateEn}-${d.en}`}
                    type="button"
                    onClick={() => handleChooseDistrict(d)}
                    className="text-left min-h-[3rem] px-3 py-2 rounded-xl bg-dj-surface hover:bg-dj-surface-2 border border-dj-line text-[0.9375rem] font-medium leading-snug cursor-pointer break-words"
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className="min-w-0">{d[language]}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" />
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="modal-apply-state-btn"
                onClick={() => handleApplyWholeState(selectedStateEn)}
                className="w-full min-h-[3rem] px-3 rounded-2xl border border-dj-accent/50 text-dj-accent text-sm font-semibold cursor-pointer active:scale-[0.99]"
              >
                {L(
                  `ଜିଲ୍ଲା ଜଣା ନାହିଁ? ପୂରା ${selectedStateObj.or} ବାଛନ୍ତୁ`,
                  `ज़िला नहीं पता? पूरा ${selectedStateObj.hi} चुनें`,
                  `Not sure of the district? Use all of ${selectedStateObj.en}`
                )}
              </button>
            </div>
          )}

          <p className="pt-1 text-[0.6875rem] text-dj-muted leading-relaxed">
            {L(
              `୩୬ ରାଜ୍ୟ/UT • ${localDigits(OFFICIAL_TOTAL_DISTRICTS_COUNT, 'or')} ଜିଲ୍ଲା • ୧୯,୫୭୮ PIN • ୧.୬୫ ଲକ୍ଷ ଡାକଘର — ସବୁ ଫୋନ୍ ଭିତରେ, ବିନା ଇଣ୍ଟରନେଟ୍‌ରେ। ତଥ୍ୟ: India Post (data.gov.in, GODL), GeoNames (CC BY 4.0)`,
              `३६ राज्य/UT • ${localDigits(OFFICIAL_TOTAL_DISTRICTS_COUNT, 'hi')} ज़िले • १९,५७८ पिनकोड • १.६५ लाख डाकघर — सब फ़ोन के अंदर, बिना इंटरनेट। डेटा: India Post (data.gov.in, GODL), GeoNames (CC BY 4.0)`,
              `36 States/UTs • ${OFFICIAL_TOTAL_DISTRICTS_COUNT} districts • 19,578 PIN codes • 1.65 lakh post offices — all on the phone, no internet needed. Data: India Post (data.gov.in, GODL), GeoNames (CC BY 4.0)`
            )}
          </p>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialogNode, document.body) : dialogNode;
};
