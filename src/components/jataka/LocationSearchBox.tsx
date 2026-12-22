import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import {
  PlaceLocation,
  searchLocalLocations,
  searchAllIndiaLocationsAsync,
  saveCustomLocation,
} from '../../core/jataka/odisha_geography_db';
import { getPopularQuickPlacesForState } from '../../core/geo/statePopularQuickPlaces';
import {
  getAllIndiaStatesSync,
  getDistrictsForStateSync,
  getStateTrilingualLabelSync,
  localizeGeoText
} from '../../core/geo/indiaOfflineSearch';
import { findMatchingOfficialDistrictForLocation } from '../../core/geo/indiaOfficialDistricts';
import {
  getRepresentativeLocationForState,
  getSavedUserLocation,
} from '../../core/geo/mobileLocationService';
import {
  BAD_POINT_TEXT,
  countryOfZone,
  MANY_PLACES_TEXT,
  NO_TYPED_PLACE_TEXT,
  locateBirthPlace,
  pickTypedPlace,
  readTypedPoint,
  zoneOfPoint,
} from '../../core/geo/birthPlace';
import { PLACE_SEARCH_ROWS } from '../../core/geo/placeSearch';
import {
  BIRTH_ZONES,
  INDIA_TZ,
  birthZoneLabel,
  guessBirthZone,
  zoneStandardOffsetHours,
} from '../../core/geo/birthTimeZone';
import {
  inferStateFromLocation,
  getStateTrilingualName,
  buildDistrictLocationId,
  formatCityWithState,
  stripStateSuffix
} from '../../core/panjika/odia_calendar_engine';
import { formatLatLonHemisphere } from '../../core/jataka/jataka_localization';
import { DistrictBrowseSheet } from '../calendar/DistrictBrowseSheet';
import { MapPin, Search, Navigation, PlusCircle, CheckCircle2, X, Compass, Globe2, Loader2 } from 'lucide-react';

interface Props {
  selectedLocation: PlaceLocation;
  onSelectLocation: (loc: PlaceLocation) => void;
  embedded?: boolean;
  /** New user: the place shown is only a starting point and has not been picked yet. */
  unconfirmed?: boolean;
}

export const LocationSearchBox: React.FC<Props> = ({ selectedLocation, onSelectLocation, embedded = false, unconfirmed = false }) => {
  // The city chosen in the top bar: offered as a one-tap birth place only while it is what is shown.
  const appCityId = useMemo(() => (unconfirmed ? getSavedUserLocation()?.id ?? null : null), [unconfirmed]);
  const { formatNumber, language } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  // Birth village by list (state → district → PIN areas / villages), no GPS.
  const [browseOpen, setBrowseOpen] = useState(false);
  const [results, setResults] = useState<PlaceLocation[]>(() => searchLocalLocations(''));
  const [isSearchingPanIndia, setIsSearchingPanIndia] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  /** Why GPS did not work (permission off, GPS off, no signal) — shown under the buttons. */
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);

  // Custom Village Form State (initialized dynamically from active selectedLocation, zero hardcoded Odisha defaults)
  const initialCustomStateEn = selectedLocation.state?.en && selectedLocation.state.en !== 'India' && selectedLocation.state.en !== 'Custom' && selectedLocation.state.en !== 'GPS Anchor'
    ? selectedLocation.state.en
    : inferStateFromLocation({
        id: selectedLocation.id,
        nameEn: selectedLocation.name.en,
        lat: selectedLocation.latitude,
        lon: selectedLocation.longitude,
      });
  const [customName, setCustomName] = useState('');
  const [customStateEn, setCustomStateEn] = useState(initialCustomStateEn);
  const [customDistrict, setCustomDistrict] = useState('');
  const [customPincode, setCustomPincode] = useState('');
  const [customLat, setCustomLat] = useState(selectedLocation.latitude.toFixed(4));
  const [customLon, setCustomLon] = useState(selectedLocation.longitude.toFixed(4));
  const [customZone, setCustomZone] = useState<string>('');
  const [customLookupBusy, setCustomLookupBusy] = useState(false);
  const [customLookupStatus, setCustomLookupStatus] = useState<string | null>(null);

  useEffect(() => {
    if (showCustomModal) {
      setCustomStateEn(initialCustomStateEn);
      setCustomLat(selectedLocation.latitude.toFixed(4));
      setCustomLon(selectedLocation.longitude.toFixed(4));
      setCustomZone('');
    }
  }, [showCustomModal, initialCustomStateEn, selectedLocation.latitude, selectedLocation.longitude, selectedLocation.tzName]);

  // A birth outside India needs that country's clock (with its summer time on the birth date).
  const customLatNum = Number.parseFloat(customLat);
  const customLonNum = Number.parseFloat(customLon);
  const customCoordsOk = Number.isFinite(customLatNum) && Number.isFinite(customLonNum);
  // Kathmandu, Dhaka and Lahore lie inside the box round India: the nearest big city tells them apart.
  const [customPointZone, setCustomPointZone] = useState<{ id: string; country?: PlaceLocation['state'] } | null>(null);
  useEffect(() => {
    // Another point: the zone picked for the old one no longer holds (London's clock for Kujang).
    setCustomZone('');
    setCustomPointZone(null);
    if (!showCustomModal || !customCoordsOk) return;
    let cancelled = false;
    zoneOfPoint(customLatNum, customLonNum)
      .then((z) => {
        if (!cancelled) setCustomPointZone({ id: z.zone.tzName || INDIA_TZ, country: z.country });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showCustomModal, customCoordsOk, customLatNum, customLonNum]);
  const customZoneEffective = customZone || customPointZone?.id || (customCoordsOk ? guessBirthZone(customLatNum, customLonNum) : INDIA_TZ);

  const statesList = useMemo(() => getAllIndiaStatesSync(), []);
  const districtsList = useMemo(() => getDistrictsForStateSync(customStateEn), [customStateEn]);

  const activeStateEn = useMemo(() => {
    const raw = selectedLocation.state?.en;
    if (raw && raw !== 'India' && raw !== 'Custom' && raw !== 'GPS Anchor') {
      return inferStateFromLocation({
        id: selectedLocation.id,
        nameEn: selectedLocation.name.en,
        lat: selectedLocation.latitude,
        lon: selectedLocation.longitude,
        stateEn: raw,
      });
    }
    return inferStateFromLocation({
      id: selectedLocation.id,
      nameEn: selectedLocation.name.en,
      lat: selectedLocation.latitude,
      lon: selectedLocation.longitude,
    });
  }, [selectedLocation]);
  const activeStateObj = useMemo(() => getStateTrilingualName(activeStateEn), [activeStateEn]);
  const activeStateDistricts = useMemo(() => getDistrictsForStateSync(activeStateEn), [activeStateEn]);
  /** A birth place abroad has no Indian state or district: the two lists then show "choose". */
  const isAbroad = !statesList.some((st) => st.en === activeStateEn);
  const matchedActiveDistrict = useMemo(
    () =>
      findMatchingOfficialDistrictForLocation(activeStateEn, {
        id: selectedLocation.id,
        nameEn: selectedLocation.name.en,
        nameHi: selectedLocation.name.hi,
        nameOr: selectedLocation.name.or,
        districtEn: selectedLocation.district?.en,
        districtOr: selectedLocation.district?.or,
        lat: selectedLocation.latitude,
        lon: selectedLocation.longitude,
      }),
    [activeStateEn, selectedLocation]
  );

  // When search input is empty on focus, show ONLY official districts / places in the active State
  const displayedDropdownResults = useMemo<PlaceLocation[]>(() => {
    if (searchQuery.trim().length > 0) return results;
    const stateNorm = activeStateEn.trim().toLowerCase();
    const statePoolHits = results.filter(
      (loc) => (loc.state?.en || '').trim().toLowerCase() === stateNorm
    );
    if (statePoolHits.length >= Math.min(4, activeStateDistricts.length)) {
      return statePoolHits;
    }
    return activeStateDistricts.map((d) => ({
      id: buildDistrictLocationId(activeStateEn, d.en),
      name: { en: d.en, hi: d.hi, or: d.or },
      district: { en: d.en, hi: d.hi, or: d.or },
      state: { en: activeStateObj.en, hi: activeStateObj.hi, or: activeStateObj.or },
      latitude: d.lat,
      longitude: d.lon,
      timezone: 5.5,
    }));
  }, [searchQuery, results, activeStateEn, activeStateDistricts, activeStateObj]);

  // A place was picked: the old GPS message has done its work.
  useEffect(() => setGpsNote(null), [selectedLocation.id]);

  const containerRef = useRef<HTMLDivElement>(null);

  // Quick select: dynamically scoped strictly to popular cities, districts & tirthas of the active State/UT
  const QUICK_PLACES = useMemo(
    () => (isAbroad ? [] : getPopularQuickPlacesForState(activeStateEn)),
    [activeStateEn, isAbroad]
  );

  // Close custom modal on Escape key
  useEffect(() => {
    if (!showCustomModal || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCustomModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCustomModal]);

  // Close dropdown on outside click or mobile touch
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // 100% Offline Pan-India Location Search (0ms sync curated + 75ms debounced lazy GeoNames Pan-India index)
  useEffect(() => {
    setResults(searchLocalLocations(searchQuery));
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setIsSearchingPanIndia(false);
      return;
    }

    let cancelled = false;
    setIsSearchingPanIndia(true);
    const timer = setTimeout(async () => {
      try {
        const home = getSavedUserLocation();
        const panResults = await searchAllIndiaLocationsAsync(trimmed, PLACE_SEARCH_ROWS, home ? { lat: home.lat, lon: home.lon } : undefined);
        if (!cancelled) {
          setResults(panResults);
        }
      } catch {
        /* keep sync curated results */
      } finally {
        if (!cancelled) {
          setIsSearchingPanIndia(false);
        }
      }
    }, 75);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // GPS Current Location Button (device GPS + Pan-India offline Haversine nearest city/village lookup)
  const handleUseDeviceGPS = async () => {
    setIsLocatingGps(true);
    setGpsNote(null);
    try {
      const res = await locateBirthPlace();
      if (!res.ok) {
        setIsDropdownOpen(false);
        setGpsNote(res.note[language]);
        return;
      }
      onSelectLocation(res.place);
      setIsDropdownOpen(false);
      setSearchQuery('');
    } catch (err) {
      console.warn('Geolocation error:', err);
      // Keep user's current selectedLocation instead of forcibly resetting to Odisha/Bhubaneswar
      setIsDropdownOpen(false);
    } finally {
      setIsLocatingGps(false);
    }
  };

  const handleAutoFillCustom = async () => {
    const qPin = customPincode.trim();
    const qName = customName.trim();
    const q = qPin || qName;
    if (!q) return;
    setCustomLookupBusy(true);
    setCustomLookupStatus(null);
    try {
      const hits = await searchAllIndiaLocationsAsync(q, PLACE_SEARCH_ROWS);
      const best = pickTypedPlace(hits, { name: qName, pin: qPin, stateEn: customStateEn, district: customDistrict });
      if (best) {
        setCustomLat(best.latitude.toFixed(4));
        setCustomLon(best.longitude.toFixed(4));
        if (best.pincode) setCustomPincode(best.pincode);
        if (best.district?.en) setCustomDistrict(best.district[language] || best.district.en);
        if (best.state?.en) setCustomStateEn(best.state.en);
        if (!customName.trim()) setCustomName(best.name[language] || best.name.en);
        setCustomLookupStatus(
          language === 'or'
            ? `✓ ଅଫ୍‌ଲାଇନ୍ ଡାଟାବେସ୍‌ରୁ ମିଳିଲା: ${best.name.or} (${best.state.or})`
            : language === 'hi'
            ? `✓ ऑफ़लाइन डेटाबेस से मिला: ${best.name.hi} (${best.state.hi})`
            : `✓ Matched offline: ${best.name.en}, ${best.state.en} (${best.latitude.toFixed(4)}°N, ${best.longitude.toFixed(4)}°E)`
        );
      } else {
        setCustomLookupStatus(NO_TYPED_PLACE_TEXT[language]);
      }
    } finally {
      setCustomLookupBusy(false);
    }
  };

  const handleSaveCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const point = readTypedPoint(customLat, customLon);
    if (!point) {
      setCustomLookupStatus(BAD_POINT_TEXT[language]);
      return;
    }
    const { lat, lon } = point;
    const inIndiaBounds = lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 97.5;
    // Ask again for this very point: the save button may be quicker than the look-up above.
    const found = await zoneOfPoint(lat, lon);
    const picked = customZone || found.zone.tzName || INDIA_TZ;
    const zone = picked === INDIA_TZ ? undefined : picked;
    const tz = zone ? zoneStandardOffsetHours(zone) : 5.5;
    const trimmedCustomName = customName.trim();
    const trimmedDist = customDistrict.trim();
    const tName = localizeGeoText(trimmedCustomName);
    const matchedDistPreset = trimmedDist
      ? districtsList.find(
          d =>
            d.en.toLowerCase() === trimmedDist.toLowerCase() ||
            d.hi === trimmedDist ||
            d.or === trimmedDist
        )
      : undefined;
    const tDist = matchedDistPreset
      ? { en: matchedDistPreset.en, hi: matchedDistPreset.hi, or: matchedDistPreset.or }
      : trimmedDist
      ? localizeGeoText(trimmedDist)
      : null;
    const matchedState = statesList.find(s => s.en === customStateEn);
    const stateObj =
      (zone && (zone === found.zone.tzName && found.country ? found.country : countryOfZone(zone))) ||
      matchedState ||
      (inIndiaBounds
        ? getStateTrilingualLabelSync(customStateEn || 'India')
        : { en: 'Custom', hi: 'कस्टम', or: 'କଷ୍ଟମ' });

    const place: PlaceLocation = {
      id: `custom_${Date.now()}`,
      name: tName,
      // An Indian district or PIN left in the form does not belong to a place abroad.
      district: (!zone && tDist) || undefined,
      state: stateObj,
      latitude: lat,
      longitude: lon,
      timezone: tz,
      ...(zone ? { tzName: zone } : {}),
      pincode: (!zone && customPincode.trim()) || undefined,
    };
    saveCustomLocation(place);
    onSelectLocation(place);
    setShowCustomModal(false);
    setIsDropdownOpen(false);
    setCustomLookupStatus(null);
  };

  const wrapperCls = embedded
    ? 'relative rounded-2xl bg-dj-surface border border-dj-line/75 p-3.5 sm:p-4'
    : 'relative bg-gradient-to-b from-dj-surface to-dj-surface border border-dj-accent/35 border-t-dj-accent/55 rounded-3xl p-4 sm:p-5 shadow-lg';

  return (
    <div className={wrapperCls} ref={containerRef}>
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-dj-text/10 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-dj-accent/15 border border-dj-accent/30 text-dj-accent">
            <Compass className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-dj-text flex items-center gap-1.5">
              <span>{language === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ ଓ ଭୌଗୋଳିକ ସ୍ଥିତି' : language === 'hi' ? 'जन्म स्थान व भौगोलिक निर्देशांक' : 'Birthplace & Coordinates'}</span>
            </h4>
          </div>
        </div>

        {/* Live GPS Telemetry Badge */}
        <div className={`${unconfirmed ? 'hidden' : 'flex'} items-center gap-2`}>
          <span className="text-[0.6875rem] font-mono text-dj-accent bg-dj-surface px-2.5 py-1 rounded-lg border border-dj-accent/30 flex items-center gap-1.5">
            <Globe2 className="w-3 h-3 text-dj-accent shrink-0" />
            <span>{formatLatLonHemisphere(selectedLocation.latitude, selectedLocation.longitude, 4, formatNumber)}</span>
            <span className="text-dj-muted">
              • {selectedLocation.tzName && selectedLocation.tzName !== INDIA_TZ
                ? birthZoneLabel(selectedLocation.tzName, language)
                : selectedLocation.timezone === 5.5
                ? `IST +${formatNumber('5.5')}h`
                : `UTC${selectedLocation.timezone >= 0 ? '+' : ''}${formatNumber(selectedLocation.timezone)}h`}
            </span>
          </span>
        </div>
      </div>

      {/* Wide Search Input + Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-dj-accent/80 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder={
              language === 'or'
                ? 'ସମଗ୍ର ଭାରତ: ଗାଁ, ସହର, ଜିଲ୍ଲା ବା ପିନ୍‌କୋଡ୍ ଖୋଜନ୍ତୁ...'
                : language === 'hi'
                ? 'संपूर्ण भारत: गाँव, शहर, ज़िला या पिनकोड खोजें...'
                : 'Search All India: village, town, city or 6-digit PIN...'
            }
            value={searchQuery}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            className="w-full min-h-[44px] bg-dj-surface border border-dj-line focus:border-dj-accent rounded-xl pl-10 pr-10 py-2 text-xs sm:text-sm text-dj-text placeholder-dj-muted focus:outline-none transition-colors"
          />
          {isSearchingPanIndia ? (
            <Loader2 className="w-4 h-4 text-dj-accent animate-spin absolute right-3 top-3.5" />
          ) : searchQuery ? (
            <button
              type="button"
              aria-label={language === 'or' ? 'ଖୋଜ ସଫା କରନ୍ତୁ' : language === 'hi' ? 'खोज साफ़ करें' : 'Clear search'}
              onClick={() => setSearchQuery('')}
              className="absolute right-1.5 top-1.5 p-2 rounded-lg text-dj-muted hover:text-dj-text hover:bg-dj-text/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleUseDeviceGPS}
          disabled={isLocatingGps}
          title={language === 'or' ? 'ମୋର ପ୍ରକୃତ GPS ସ୍ଥାନ ନିଅନ୍ତୁ' : language === 'hi' ? 'मेरा वास्तविक GPS स्थान लें' : 'Use device GPS coordinates'}
          className="min-h-[44px] px-3.5 py-2 bg-dj-good/15 border border-dj-good/40 hover:bg-dj-good/25 disabled:opacity-60 text-dj-good rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>{isLocatingGps ? (language === 'or' ? 'ଖୋଜୁଛି...' : language === 'hi' ? 'खोज रहा है...' : 'Locating...') : (language === 'or' ? 'ମୋର GPS' : language === 'hi' ? 'मेरा GPS' : 'Use GPS')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCustomLookupStatus(null);
            setCustomStateEn(activeStateEn || selectedLocation.state?.en || 'Delhi');
            setCustomLat(selectedLocation.latitude.toFixed(4));
            setCustomLon(selectedLocation.longitude.toFixed(4));
            setCustomDistrict(selectedLocation.district?.[language] || '');
            setShowCustomModal(true);
          }}
          title={language === 'or' ? 'ନିଜ ଗାଁ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'कस्टम गांव जोड़ें' : 'Add custom village coordinates'}
          className="min-h-[44px] px-3.5 py-2 bg-dj-accent/10 border border-dj-accent/35 hover:bg-dj-accent/20 text-dj-accent rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{language === 'or' ? 'ଗାଁ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'गांव जोड़ें' : 'Custom Place'}</span>
        </button>
      </div>
      {gpsNote && (
        <p role="alert" data-testid="locbox-gps-note" className="mt-2 text-[0.75rem] leading-relaxed text-dj-bad">{gpsNote}</p>
      )}

      {/* Direct All-India 36 States/UTs + 778 Districts Instant Selector Row */}
      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="flex items-center gap-1.5 bg-dj-surface border border-dj-info/35 rounded-xl px-2.5 py-1.5">
          <span className="text-[0.6875rem] font-bold text-dj-info shrink-0">
            🏛️ {language === 'or' ? 'ରାଜ୍ୟ:' : language === 'hi' ? 'राज्य:' : 'State:'}
          </span>
          <select
            data-testid="locbox-state-select"
            aria-label={language === 'or' ? 'ରାଜ୍ୟ ବାଛନ୍ତୁ (୩୬)' : language === 'hi' ? 'राज्य चुनें (36)' : 'Select State or UT (All 36)'}
            value={isAbroad ? '' : activeStateEn}
            onChange={(e) => {
              const nextStEn = e.target.value;
              if (!nextStEn) return;
              const rep = getRepresentativeLocationForState(nextStEn);
              const stLabel = getStateTrilingualName(nextStEn);
              const cleanEn = stripStateSuffix(rep.nameEn, stLabel.en) || rep.nameEn;
              const cleanHi = stripStateSuffix(rep.nameHi, stLabel.hi) || rep.nameHi;
              const cleanOr = stripStateSuffix(rep.nameOr, stLabel.or) || rep.nameOr;
              onSelectLocation({
                id: rep.id,
                name: { en: cleanEn, hi: cleanHi, or: cleanOr },
                district: { en: cleanEn, hi: cleanHi, or: rep.districtOr || cleanOr },
                state: { en: stLabel.en, hi: stLabel.hi, or: stLabel.or },
                latitude: rep.lat,
                longitude: rep.lon,
                timezone: 5.5,
              });
              setIsDropdownOpen(false);
            }}
            className="flex-1 min-w-0 bg-transparent text-xs font-bold text-dj-info focus:outline-none cursor-pointer truncate"
          >
            {isAbroad && (
              <option value="" className="bg-dj-surface text-dj-text">
                {language === 'or' ? 'ଭାରତର ରାଜ୍ୟ ବାଛନ୍ତୁ' : language === 'hi' ? 'भारत का राज्य चुनें' : 'Choose an Indian state'}
              </option>
            )}
            {statesList.map((st) => (
              <option key={st.en} value={st.en} className="bg-dj-surface text-dj-text">
                {st[language]}
                {language !== 'en' ? ` (${st.en})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className={`${isAbroad ? 'hidden' : 'flex'} items-center gap-1.5 bg-dj-surface border border-dj-accent/35 rounded-xl px-2.5 py-1.5`}>
          <span className="text-[0.6875rem] font-bold text-dj-accent shrink-0">
            📍 {language === 'or' ? 'ଜିଲ୍ଲା:' : language === 'hi' ? 'ज़िला:' : 'District:'}
          </span>
          <select
            data-testid="locbox-district-select"
            aria-label={language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ' : language === 'hi' ? 'ज़िला चुनें' : 'Select District'}
            value={matchedActiveDistrict?.en || ''}
            onChange={(e) => {
              const d = activeStateDistricts.find((x) => x.en === e.target.value);
              if (!d) return;
              onSelectLocation({
                id: buildDistrictLocationId(activeStateEn, d.en),
                name: { en: d.en, hi: d.hi, or: d.or },
                district: { en: d.en, hi: d.hi, or: d.or },
                state: { en: activeStateObj.en, hi: activeStateObj.hi, or: activeStateObj.or },
                latitude: d.lat,
                longitude: d.lon,
                timezone: 5.5,
              });
              setIsDropdownOpen(false);
            }}
            className="flex-1 min-w-0 bg-transparent text-xs font-bold text-dj-accent focus:outline-none cursor-pointer truncate"
          >
            {!matchedActiveDistrict && (
              <option value="" className="bg-dj-surface text-dj-text">
                {language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ' : language === 'hi' ? 'ज़िला चुनें' : 'Choose a district'}
              </option>
            )}
            {activeStateDistricts.map((d) => (
              <option key={d.en} value={d.en} className="bg-dj-surface text-dj-text">
                {d[language]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        data-testid="locbox-browse-villages"
        onClick={() => {
          setIsDropdownOpen(false);
          setBrowseOpen(true);
        }}
        className="mt-2 w-full min-h-[2.75rem] px-3 rounded-xl border border-dj-accent/40 text-dj-accent text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99]"
      >
        <MapPin className="w-4 h-4 shrink-0" />
        {language === 'or'
          ? 'ଜିଲ୍ଲାରୁ ଜନ୍ମ ଗାଁ / PIN ବାଛନ୍ତୁ'
          : language === 'hi'
          ? 'ज़िले से जन्म का गाँव / पिनकोड चुनें'
          : 'Pick the birth village / PIN by district'}
      </button>
      <DistrictBrowseSheet
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        language={language}
        startStateEn={activeStateEn}
        onChoose={(place) => onSelectLocation(place)}
        backKey="djBirthPlaceBrowse"
      />

      {/* Quick Select Popular Places (strictly scoped to the active State/UT; single horizontal swipe row on mobile) */}
      <div
        data-testid="locbox-quick-places-strip"
        className={`${isAbroad ? 'hidden' : 'flex'} mt-2.5 flex-nowrap sm:flex-wrap items-center gap-1.5 py-0.5 overflow-x-auto mobile-touch-scroll no-scrollbar`}
      >
        <span className="text-[0.6875rem] text-dj-muted font-semibold uppercase tracking-wider shrink-0 mr-1">
          {language === 'or'
            ? `ଶୀଘ୍ର ଚୟନ (${activeStateObj.or}):`
            : language === 'hi'
              ? `त्वरित चयन (${activeStateObj.hi}):`
              : `Quick (${activeStateObj.en}):`}
        </span>
        {QUICK_PLACES.map((p) => {
          const normalizedSel = stripStateSuffix(selectedLocation.name.en, activeStateObj.en).split(' (')[0].trim().toLowerCase();
          const normalizedQuick = p.name.en.split(' (')[0].trim().toLowerCase();
          const isSelected =
            selectedLocation.id === p.id ||
            normalizedSel === normalizedQuick ||
            (normalizedSel === 'port blair' && p.id === 'qp_port_blair');
          return (
            <button
              key={p.id}
              type="button"
              data-testid={`locbox-quick-chip-${p.id}`}
              onClick={() => {
                onSelectLocation(p);
                setIsDropdownOpen(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-[0.6875rem] font-semibold transition-all whitespace-nowrap border shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-r from-dj-accent to-dj-accent text-dj-on-accent font-black border-dj-accent shadow-sm'
                  : 'bg-dj-surface/30 text-dj-muted border-dj-text/10 hover:border-dj-accent/40 hover:text-dj-accent'
              }`}
            >
              {p.name[language]}
            </button>
          );
        })}
      </div>

      {unconfirmed && (
        <div
          data-testid="locbox-unconfirmed"
          className="mt-2.5 rounded-xl border border-dj-accent/40 bg-dj-accent/10 px-3 py-2 text-xs space-y-2"
        >
          <p className="font-bold text-dj-text">
            {language === 'or'
              ? 'ଜନ୍ମ ସ୍ଥାନ ଖୋଜନ୍ତୁ, ଜିଲ୍ଲା ବାଛନ୍ତୁ ବା GPS ନିଅନ୍ତୁ।'
              : language === 'hi'
              ? 'जन्म स्थान खोजें, ज़िला चुनें या GPS लें।'
              : 'Search the birth place, pick a district or use GPS.'}
          </p>
          {appCityId && appCityId === selectedLocation.id && (
          <button
            type="button"
            data-testid="locbox-confirm-current"
            onClick={() => onSelectLocation(selectedLocation)}
            className="min-h-[44px] w-full rounded-xl border border-dj-accent/50 bg-dj-surface px-3 text-[0.75rem] font-bold text-dj-accent cursor-pointer active:scale-[0.98] truncate"
          >
            {language === 'or'
              ? `ଜନ୍ମ ${selectedLocation.name.or}ରେ`
              : language === 'hi'
              ? `जन्म ${selectedLocation.name.hi} में हुआ`
              : `Born in ${selectedLocation.name.en}`}
          </button>
          )}
        </div>
      )}

      {/* Selected Location Summary Line (Always shows City/District AND State clearly) */}
      <div
        data-testid="locbox-selected-summary"
        className={`mt-2.5 ${unconfirmed ? 'hidden' : 'flex'} flex-wrap items-center justify-between gap-2 bg-dj-surface/30 border border-dj-text/10 rounded-xl px-3 py-2 text-xs`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-dj-good shrink-0" />
          <span className="font-bold text-dj-text truncate">
            {formatCityWithState(
              `${selectedLocation.name[language]}${
                selectedLocation.district &&
                selectedLocation.district[language] !== selectedLocation.name[language]
                  ? ` (${selectedLocation.district[language]})`
                  : ''
              }`,
              isAbroad ? selectedLocation.state[language] : activeStateObj[language]
            )}
          </span>
          {selectedLocation.pincode && (
            <span className="text-dj-muted text-[0.6875rem] font-mono bg-dj-text/5 px-1.5 py-0.5 rounded">PIN: {selectedLocation.pincode}</span>
          )}
        </div>
        <span className="text-[0.6875rem] text-dj-good/90 font-bold">
          🏛️ {isAbroad ? selectedLocation.state[language] : activeStateObj[language]} • {language === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ' : language === 'hi' ? 'जन्म स्थान' : 'Birth place'}
        </span>
      </div>

      {/* Autocomplete Search Dropdown */}
      {isDropdownOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-dj-surface border-2 border-dj-accent/60 rounded-3xl shadow-2xl p-3 max-h-72 overflow-y-auto mobile-touch-scroll-y touch-pan-y cosmic-visible-scrollbar pr-2">
          <div className="text-[0.6875rem] text-dj-muted font-semibold px-2 pb-2 uppercase tracking-wider flex items-center justify-between gap-2 border-b border-dj-line">
            <span className="truncate">
              {!searchQuery.trim()
                ? language === 'or'
                  ? `${activeStateObj.or} • ଜିଲ୍ଲା ଓ ସ୍ଥାନ`
                  : language === 'hi'
                  ? `${activeStateObj.hi} • ज़िले व स्थान`
                  : `${activeStateObj.en} • Districts & Hubs`
                : language === 'or'
                ? 'ସମଗ୍ର ଭାରତ • ୧୯,୫୦୦+ ପିନ୍ ଓ ୬,୫୦୦+ ସହର'
                : language === 'hi'
                ? 'संपूर्ण भारत • 19,500+ पिन व 6,500+ शहर'
                : 'All India • 19,500+ PINs & 6,500+ Cities • Offline'}
            </span>
            <span className="text-dj-accent font-mono shrink-0">{formatNumber(displayedDropdownResults.length)}</span>
          </div>

          <div role="listbox" aria-label="Matching birthplaces" className="space-y-1.5 mt-2">
            {displayedDropdownResults.map((loc) => {
              const isSelected = selectedLocation.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onSelectLocation(loc);
                    setIsDropdownOpen(false);
                    setSearchQuery('');
                  }}
                  className={`w-full text-left p-2.5 rounded-2xl flex items-center justify-between text-xs cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-dj-accent/25 text-dj-accent border border-dj-accent/50 font-bold'
                      : 'text-dj-text hover:bg-dj-text/10 hover:text-dj-accent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <MapPin className="w-4 h-4 text-dj-accent shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold truncate">
                        {loc.name[language]}
                        {loc.district ? ` • ${loc.district[language]}` : ''}
                      </div>
                      <div className="text-[0.6875rem] text-dj-muted truncate">
                        {loc.state[language]} {loc.pincode ? `• PIN: ${loc.pincode}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-[0.6875rem] text-dj-muted font-mono shrink-0 ml-2 bg-dj-surface-2 px-2 py-1 rounded-lg border border-dj-line">
                    {formatLatLonHemisphere(loc.latitude, loc.longitude, 2, formatNumber)}
                  </span>
                </button>
              );
            })}
            {searchQuery.trim() && displayedDropdownResults.length >= PLACE_SEARCH_ROWS && (
              <p className="px-3 py-2 text-[0.75rem] leading-snug text-dj-muted">{MANY_PLACES_TEXT[language]}</p>
            )}
          </div>
        </div>
      )}

      {/* Custom Village Modal (portal so it floats cleanly above bottom sheets & headers) */}
      {showCustomModal && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10050] bg-dj-surface/80 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCustomModal(false); }}
        >
          <form
            onSubmit={handleSaveCustom}
            className="w-full max-w-md bg-dj-surface border-2 border-dj-accent rounded-3xl p-5 sm:p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-dj-line pb-3">
              <h4 className="text-sm font-bold text-dj-accent flex items-center gap-2 font-serif">
                <PlusCircle className="w-4 h-4" />
                <span>
                  {language === 'or'
                    ? 'ସମଗ୍ର ଭାରତ: କଷ୍ଟମ ଗ୍ରାମ / ସ୍ଥାନ ଯୋଡ଼ନ୍ତୁ'
                    : language === 'hi'
                    ? 'संपूर्ण भारत: कस्टम गांव या स्थान जोड़ें'
                    : 'All India: Add Custom Village or Place'}
                </span>
              </h4>
              <button
                type="button"
                aria-label={language === 'or' ? 'ମଡାଲ୍ ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'मोडल बंद करें' : 'Close dialog'}
                onClick={() => setShowCustomModal(false)}
                className="p-2 rounded-lg text-dj-muted hover:text-dj-text hover:bg-dj-text/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-xs text-dj-muted block mb-1">
                  {language === 'or'
                    ? 'ଗ୍ରାମ / ସହରର ନାମ *'
                    : language === 'hi'
                    ? 'गांव / शहर का नाम *'
                    : 'Village / Town Name *'}
                </label>
                <input
                  type="text"
                  placeholder={language === 'or' ? 'ଯଥା: କଳାରାବାଙ୍କ, ବାରଣାସୀ, ପୁଣେ...' : language === 'hi' ? 'जैसे: रामपुर, वाराणसी, पुणे...' : 'e.g. Rampur, Kalarabank, Varanasi...'}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  required
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-dj-muted block mb-1">
                  {language === 'or' ? 'ପିନ୍‌କୋଡ୍' : language === 'hi' ? 'पिनकोड' : 'PIN Code'}
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder={language === 'or' ? 'ଯଥା: ୭୫୨୦୦୧' : language === 'hi' ? 'जैसे: ११०००१' : 'e.g. 110001'}
                  value={customPincode}
                  onChange={(e) => setCustomPincode(e.target.value)}
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono focus:outline-none"
                />
              </div>
            </div>

            {/* State + District Preset Selectors (All 36 States/UTs & 778 Districts) */}
            {statesList.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs text-dj-muted block mb-1">
                    {language === 'or' ? 'ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ' : language === 'hi' ? 'राज्य / केंद्रशासित प्रदेश' : 'State / UT (All 36)'}
                  </label>
                  <select
                    value={customStateEn}
                    onChange={(e) => setCustomStateEn(e.target.value)}
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-2.5 py-2 text-xs text-dj-text focus:outline-none cursor-pointer"
                  >
                    {statesList.map(st => (
                      <option key={st.en} value={st.en} className="bg-dj-surface text-dj-text">
                        {st[language]} ({st.en})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-dj-muted block mb-1">
                    {language === 'or' ? 'ଜିଲ୍ଲା ପ୍ରିସେଟ୍' : language === 'hi' ? 'ज़िला प्रीसेट' : 'District Preset'}
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      const d = districtsList.find(x => x.en === e.target.value);
                      if (d) {
                        setCustomDistrict(d[language] || d.en);
                        setCustomLat(d.lat.toFixed(4));
                        setCustomLon(d.lon.toFixed(4));
                      }
                    }}
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-2.5 py-2 text-xs text-dj-text focus:outline-none cursor-pointer"
                  >
                    <option value="" className="bg-dj-surface text-dj-muted">
                      {language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ...' : language === 'hi' ? 'ज़िला चुनें...' : 'Pick district centroid...'}
                    </option>
                    {districtsList.map(d => (
                      <option key={d.en} value={d.en} className="bg-dj-surface text-dj-text">
                        {d[language]} ({d.en})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs text-dj-muted block mb-1">
                {language === 'or' ? 'ଜିଲ୍ଲା ନାମ' : language === 'hi' ? 'ज़िला' : 'District / Region'}
              </label>
              <input
                type="text"
                placeholder={language === 'or' ? 'ଯଥା: ପୁରୀ, ପାଟନା, ବାରଣାସୀ, ଜୟପୁର...' : language === 'hi' ? 'जैसे: जयपुर, पटना, वाराणसी, पुणे...' : 'e.g. Jaipur, Varanasi, Patna, Pune...'}
                value={customDistrict}
                onChange={(e) => setCustomDistrict(e.target.value)}
                className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-dj-muted block mb-1">
                  {language === 'or'
                    ? 'ଅକ୍ଷାଂଶ (Latitude, +N/-S)'
                    : language === 'hi'
                    ? 'अक्षांश (Latitude, +N/-S)'
                    : 'Latitude (+N / -S)'}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  required
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-dj-muted block mb-1">
                  {language === 'or'
                    ? 'ଦ୍ରାଘିମାଂଶ (Longitude, +E/-W)'
                    : language === 'hi'
                    ? 'देशांतर (Longitude, +E/-W)'
                    : 'Longitude (+E / -W)'}
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  required
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono focus:outline-none"
                />
              </div>
            </div>

            {customCoordsOk && (
              <div data-testid="locbox-custom-zone">
                <label className="text-xs text-dj-muted block mb-1" htmlFor="locbox-custom-zone-select">
                  {language === 'or'
                    ? 'ଜନ୍ମ ଦେଶର ସମୟ ଅଞ୍ଚଳ'
                    : language === 'hi'
                    ? 'जन्म के देश का समय क्षेत्र'
                    : 'Time zone of the birth country'}
                </label>
                <select
                  id="locbox-custom-zone-select"
                  data-testid="locbox-custom-zone-select"
                  value={customZoneEffective}
                  onChange={(e) => setCustomZone(e.target.value)}
                  className="w-full min-h-[44px] bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text focus:outline-none"
                >
                  {!BIRTH_ZONES.some(z => z.id === customZoneEffective) && (
                    <option value={customZoneEffective} className="bg-dj-surface text-dj-text">
                      {customPointZone?.country?.[language] || customZoneEffective}
                    </option>
                  )}
                  {BIRTH_ZONES.map(z => (
                    <option key={z.id} value={z.id} className="bg-dj-surface text-dj-text">
                      {z[language]}
                    </option>
                  ))}
                </select>
                <p className="text-[0.6875rem] text-dj-muted mt-1 leading-snug">
                  {language === 'or'
                    ? 'ଜନ୍ମ ଦିନର ଗ୍ରୀଷ୍ମ ସମୟ (DST) ନିଜେ ଗଣାଯିବ। ଜନ୍ମ ସମୟ ସେ ଦେଶର ଘଣ୍ଟା ଅନୁସାରେ ଦିଅନ୍ତୁ।'
                    : language === 'hi'
                    ? 'जन्म के दिन का समर टाइम (DST) अपने आप जुड़ेगा। जन्म समय उसी देश की घड़ी से भरें।'
                    : 'Summer time (DST) on the birth date is applied for you. Enter the birth time as that country\'s clock showed it.'}
                </p>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleAutoFillCustom}
                disabled={customLookupBusy || (!customPincode.trim() && !customName.trim())}
                className="w-full py-2 px-3 rounded-xl bg-dj-info/15 hover:bg-dj-info/25 border border-dj-info/40 text-dj-info text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {customLookupBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Compass className="w-3.5 h-3.5 text-dj-info" />}
                <span>
                  {language === 'or'
                    ? 'ପିନ୍‌କୋଡ୍ / ସହରରୁ ସ୍ଥାନ ଅଫ୍‌ଲାଇନ୍ ପୂରଣ କରନ୍ତୁ'
                    : language === 'hi'
                    ? 'पिनकोड / शहर से स्थान ऑफ़लाइन भरें'
                    : 'Auto-Fill Real Coords from PIN / Town (Offline)'}
                </span>
              </button>
              {customLookupStatus && (
                <p className="text-[0.6875rem] font-semibold text-dj-good text-center mt-1.5">{customLookupStatus}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-dj-line">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 text-xs text-dj-muted hover:text-dj-text cursor-pointer"
              >
                {language === 'or' ? 'ବାତିଲ୍' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-dj-accent hover:bg-dj-accent text-dj-on-accent rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer"
              >
                {language === 'or' ? 'ସୁନିଶ୍ଚିତ କରନ୍ତୁ' : language === 'hi' ? 'सहेजें' : 'Save Place'}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};