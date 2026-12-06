import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import {
  PlaceLocation,
  searchLocalLocations,
  searchAllIndiaLocationsAsync,
  findNearestAllIndiaLocationAsync,
  saveCustomLocation,
  estimateTimezoneOffset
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
  requestMobileGPSLocation,
  getRepresentativeLocationForState
} from '../../core/geo/mobileLocationService';
import { GPS_FAIL_TEXT } from '../../core/geo/deviceLocation';
import {
  inferStateFromLocation,
  getStateTrilingualName,
  buildDistrictLocationId,
  formatCityWithState,
  stripStateSuffix
} from '../../core/panjika/odia_calendar_engine';
import { formatLatLonHemisphere } from '../../core/jataka/jataka_localization';
import { MapPin, Search, Navigation, PlusCircle, CheckCircle2, X, Compass, Globe2, Loader2 } from 'lucide-react';

interface Props {
  selectedLocation: PlaceLocation;
  onSelectLocation: (loc: PlaceLocation) => void;
  embedded?: boolean;
}

export const LocationSearchBox: React.FC<Props> = ({ selectedLocation, onSelectLocation, embedded = false }) => {
  const { formatNumber, language } = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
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
  const [customLookupBusy, setCustomLookupBusy] = useState(false);
  const [customLookupStatus, setCustomLookupStatus] = useState<string | null>(null);

  useEffect(() => {
    if (showCustomModal) {
      setCustomStateEn(initialCustomStateEn);
      setCustomLat(selectedLocation.latitude.toFixed(4));
      setCustomLon(selectedLocation.longitude.toFixed(4));
    }
  }, [showCustomModal, initialCustomStateEn, selectedLocation.latitude, selectedLocation.longitude]);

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

  const containerRef = useRef<HTMLDivElement>(null);

  // Quick select: dynamically scoped strictly to popular cities, districts & tirthas of the active State/UT
  const QUICK_PLACES = useMemo(
    () => getPopularQuickPlacesForState(activeStateEn),
    [activeStateEn]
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
        const panResults = await searchAllIndiaLocationsAsync(trimmed, 25);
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
      const res = await requestMobileGPSLocation();
      if (!res.success) {
        setIsDropdownOpen(false);
        setGpsNote(res.reason ? GPS_FAIL_TEXT[res.reason].title[language] + ' — ' + GPS_FAIL_TEXT[res.reason].help[language] : res.message[language]);
        return;
      }
      const nearestOffline = await findNearestAllIndiaLocationAsync(res.location.lat, res.location.lon);
      const isNearKnownPlace = nearestOffline.distanceKm < 250;
      const inIndiaBounds = res.location.lat >= 6 && res.location.lat <= 37.5 && res.location.lon >= 68 && res.location.lon <= 97.5;
      const tz = inIndiaBounds ? 5.5 : (nearestOffline.place.timezone ?? estimateTimezoneOffset(res.location.lon));

      const matchedPlace = nearestOffline.place;
      const gpsPlace: PlaceLocation = {
        id: res.location.id,
        name: isNearKnownPlace
          ? {
              en: `${matchedPlace.name.en.split(' (')[0]} (${res.isExactGps ? 'Live GPS' : 'Saved'})`,
              hi: `${matchedPlace.name.hi.split(' (')[0]} (${res.isExactGps ? 'लाइव GPS' : 'सहेजा गया'})`,
              or: `${matchedPlace.name.or.split(' (')[0]} (${res.isExactGps ? 'GPS' : 'ସଂରକ୍ଷିତ'})`
            }
          : {
              en: 'Current GPS Location',
              hi: 'वर्तमान GPS स्थान',
              or: 'ବର୍ତ୍ତମାନ GPS ସ୍ଥାନ'
            },
        district: isNearKnownPlace && matchedPlace.district
          ? matchedPlace.district
          : isNearKnownPlace
          ? {
              en: matchedPlace.name.en.split(' (')[0],
              hi: matchedPlace.name.hi.split(' (')[0],
              or: matchedPlace.name.or.split(' (')[0]
            }
          : undefined,
        state: isNearKnownPlace
          ? matchedPlace.state
          : inIndiaBounds
          ? getStateTrilingualName(
              inferStateFromLocation({ lat: res.location.lat, lon: res.location.lon })
            )
          : { en: 'GPS Anchor', hi: 'GPS निर्देशांक', or: 'GPS ସ୍ଥିତି' },
        latitude: res.location.lat,
        longitude: res.location.lon,
        timezone: tz,
        pincode: matchedPlace.pincode
      };
      onSelectLocation(gpsPlace);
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
      const hits = await searchAllIndiaLocationsAsync(q, 8);
      const best =
        hits.find(h => (qPin && h.pincode === qPin) || (qName && h.name.en.toLowerCase() === qName.toLowerCase())) ||
        hits[0];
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
        setCustomLookupStatus(
          language === 'or'
            ? 'ମିଳିଲା ନାହିଁ — ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ପ୍ରିସେଟ୍ ବାଛନ୍ତୁ।'
            : language === 'hi'
            ? 'नहीं मिला — कृपया राज्य व ज़िला प्रीसेट चुनें।'
            : 'No exact match — select State & District preset below.'
        );
      }
    } finally {
      setCustomLookupBusy(false);
    }
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const parsedLat = Number.parseFloat(customLat);
    const parsedLon = Number.parseFloat(customLon);
    const lat = Number.isFinite(parsedLat) ? Math.max(-89.9, Math.min(89.9, parsedLat)) : selectedLocation.latitude;
    const lon = Number.isFinite(parsedLon) ? Math.max(-180, Math.min(180, parsedLon)) : selectedLocation.longitude;
    const inIndiaBounds = lat >= 6 && lat <= 37.5 && lon >= 68 && lon <= 97.5;
    const tz = inIndiaBounds ? 5.5 : estimateTimezoneOffset(lon);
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
      matchedState ||
      (inIndiaBounds
        ? getStateTrilingualLabelSync(customStateEn || 'India')
        : { en: 'Custom', hi: 'कस्टम', or: 'କଷ୍ଟମ' });

    const place: PlaceLocation = {
      id: `custom_${Date.now()}`,
      name: tName,
      district: tDist || undefined,
      state: stateObj,
      latitude: lat,
      longitude: lon,
      timezone: tz,
      pincode: customPincode.trim() || undefined,
    };
    saveCustomLocation(place);
    onSelectLocation(place);
    setShowCustomModal(false);
    setIsDropdownOpen(false);
    setCustomLookupStatus(null);
  };

  const wrapperCls = embedded
    ? 'relative rounded-2xl bg-[#0c1428] border border-slate-700/75 p-3.5 sm:p-4'
    : 'relative bg-gradient-to-b from-[#0b1224] to-[#050811] border border-cosmic-gold/35 border-t-cosmic-gold/55 rounded-3xl p-4 sm:p-5 shadow-[0_14px_35px_rgba(0,0,0,0.65)]';

  return (
    <div className={wrapperCls} ref={containerRef}>
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300">
            <Compass className="w-3.5 h-3.5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-1.5">
              <span>{language === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ ଓ ଭୌଗୋଳିକ ସ୍ଥିତି' : language === 'hi' ? 'जन्म स्थान व भौगोलिक निर्देशांक' : 'Birthplace & Coordinates'}</span>
            </h4>
          </div>
        </div>

        {/* Live GPS Telemetry Badge */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-amber-200 bg-[#060b17] px-2.5 py-1 rounded-lg border border-amber-400/30 flex items-center gap-1.5">
            <Globe2 className="w-3 h-3 text-amber-400 shrink-0" />
            <span>{formatLatLonHemisphere(selectedLocation.latitude, selectedLocation.longitude, 4, formatNumber)}</span>
            <span className="text-slate-300">
              • {selectedLocation.timezone === 5.5
                ? `IST +${formatNumber('5.5')}h`
                : `UTC${selectedLocation.timezone >= 0 ? '+' : ''}${formatNumber(selectedLocation.timezone)}h`}
            </span>
          </span>
        </div>
      </div>

      {/* Wide Search Input + Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-amber-400/80 absolute left-3.5 top-3" />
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
            className="w-full min-h-[44px] bg-[#060b17] border border-slate-700 focus:border-amber-400 rounded-xl pl-10 pr-10 py-2 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none transition-colors"
          />
          {isSearchingPanIndia ? (
            <Loader2 className="w-4 h-4 text-amber-400 animate-spin absolute right-3 top-3.5" />
          ) : searchQuery ? (
            <button
              type="button"
              aria-label={language === 'or' ? 'ଖୋଜ ସଫା କରନ୍ତୁ' : language === 'hi' ? 'खोज साफ़ करें' : 'Clear search'}
              onClick={() => setSearchQuery('')}
              className="absolute right-1.5 top-1.5 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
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
          className="min-h-[44px] px-3.5 py-2 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 disabled:opacity-60 text-emerald-300 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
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
          className="min-h-[44px] px-3.5 py-2 bg-amber-500/10 border border-amber-400/35 hover:bg-amber-500/20 text-amber-300 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{language === 'or' ? 'ଗାଁ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'गांव जोड़ें' : 'Custom Place'}</span>
        </button>
      </div>
      {gpsNote && (
        <p role="alert" data-testid="locbox-gps-note" className="mt-2 text-[0.75rem] leading-relaxed text-rose-300">{gpsNote}</p>
      )}

      {/* Direct All-India 36 States/UTs + 778 Districts Instant Selector Row */}
      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="flex items-center gap-1.5 bg-[#060b17] border border-cyan-500/35 rounded-xl px-2.5 py-1.5">
          <span className="text-[10px] font-bold text-cyan-300 shrink-0">
            🏛️ {language === 'or' ? 'ରାଜ୍ୟ:' : language === 'hi' ? 'राज्य:' : 'State:'}
          </span>
          <select
            data-testid="locbox-state-select"
            aria-label={language === 'or' ? 'ରାଜ୍ୟ ବାଛନ୍ତୁ (୩୬)' : language === 'hi' ? 'राज्य चुनें (36)' : 'Select State or UT (All 36)'}
            value={activeStateEn}
            onChange={(e) => {
              const nextStEn = e.target.value;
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
            className="flex-1 min-w-0 bg-transparent text-xs font-bold text-cyan-100 focus:outline-none cursor-pointer truncate"
          >
            {statesList.map((st) => (
              <option key={st.en} value={st.en} className="bg-[#060b17] text-slate-100">
                {st[language]}
                {language !== 'en' ? ` (${st.en})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-[#060b17] border border-amber-400/35 rounded-xl px-2.5 py-1.5">
          <span className="text-[10px] font-bold text-amber-300 shrink-0">
            📍 {language === 'or' ? 'ଜିଲ୍ଲା:' : language === 'hi' ? 'ज़िला:' : 'District:'}
          </span>
          <select
            data-testid="locbox-district-select"
            aria-label={language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ' : language === 'hi' ? 'ज़िला चुनें' : 'Select District'}
            value={matchedActiveDistrict?.en || activeStateDistricts[0]?.en || ''}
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
            className="flex-1 min-w-0 bg-transparent text-xs font-bold text-amber-100 focus:outline-none cursor-pointer truncate"
          >
            {activeStateDistricts.map((d) => (
              <option key={d.en} value={d.en} className="bg-[#060b17] text-slate-100">
                {d[language]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Select Popular Places (strictly scoped to the active State/UT; single horizontal swipe row on mobile) */}
      <div
        data-testid="locbox-quick-places-strip"
        className="mt-2.5 flex flex-nowrap sm:flex-wrap items-center gap-1.5 py-0.5 overflow-x-auto mobile-touch-scroll no-scrollbar"
      >
        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider shrink-0 mr-1">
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
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap border shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-cosmic-950 font-black border-amber-300 shadow-sm'
                  : 'bg-black/30 text-slate-300 border-white/10 hover:border-amber-400/40 hover:text-amber-200'
              }`}
            >
              {p.name[language]}
            </button>
          );
        })}
      </div>

      {/* Selected Location Summary Line (Always shows City/District AND State clearly) */}
      <div
        data-testid="locbox-selected-summary"
        className="mt-2.5 flex flex-wrap items-center justify-between gap-2 bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-bold text-slate-100 truncate">
            {formatCityWithState(
              `${selectedLocation.name[language]}${
                selectedLocation.district &&
                selectedLocation.district[language] !== selectedLocation.name[language]
                  ? ` (${selectedLocation.district[language]})`
                  : ''
              }`,
              activeStateObj[language]
            )}
          </span>
          {selectedLocation.pincode && (
            <span className="text-slate-400 text-[10px] font-mono bg-white/5 px-1.5 py-0.5 rounded">PIN: {selectedLocation.pincode}</span>
          )}
        </div>
        <span className="text-[10.5px] text-emerald-300/90 font-bold">
          🏛️ {activeStateObj[language]} • {language === 'or' ? 'ପ୍ରକୃତ ଭୂ-କେନ୍ଦ୍ରିକ ଗଣନା' : language === 'hi' ? 'सटीक भू-केंद्रिक गणना' : 'Verified Sidereal Anchor'}
        </span>
      </div>

      {/* Autocomplete Search Dropdown */}
      {isDropdownOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-[#080e1e] border-2 border-cosmic-gold/60 rounded-3xl shadow-2xl p-3 max-h-72 overflow-y-auto mobile-touch-scroll-y touch-pan-y cosmic-visible-scrollbar pr-2">
          <div className="text-[10px] text-slate-400 font-semibold px-2 pb-2 uppercase tracking-wider flex items-center justify-between gap-2 border-b border-slate-800">
            <span className="truncate">
              {!searchQuery.trim()
                ? language === 'or'
                  ? `${activeStateObj.or} • ଜିଲ୍ଲା ଓ ସ୍ଥାନ`
                  : language === 'hi'
                  ? `${activeStateObj.hi} • ज़िले व स्थान`
                  : `${activeStateObj.en} • Districts & Hubs`
                : language === 'or'
                ? 'ସମଗ୍ର ଭାରତ • ୧୯,୨୦୦+ ପିନ୍ ଓ ୬,୫୦୦+ ସହର'
                : language === 'hi'
                ? 'संपूर्ण भारत • 19,200+ पिन व 6,500+ शहर'
                : 'All India • 19,200+ PINs & 6,500+ Cities • Offline'}
            </span>
            <span className="text-cosmic-gold font-mono shrink-0">{formatNumber(displayedDropdownResults.length)}</span>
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
                      ? 'bg-cosmic-gold/25 text-cosmic-gold border border-cosmic-gold/50 font-bold'
                      : 'text-slate-200 hover:bg-white/10 hover:text-cosmic-gold'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <MapPin className="w-4 h-4 text-cosmic-saffron shrink-0" />
                    <div className="truncate">
                      <div className="font-semibold truncate">
                        {loc.name[language]}
                        {loc.district ? ` • ${loc.district[language]}` : ''}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {loc.state[language]} {loc.pincode ? `• PIN: ${loc.pincode}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-300 font-mono shrink-0 ml-2 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                    {formatLatLonHemisphere(loc.latitude, loc.longitude, 2, formatNumber)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Custom Village Modal (portal so it floats cleanly above bottom sheets & headers) */}
      {showCustomModal && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10050] bg-black/80 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCustomModal(false); }}
        >
          <form
            onSubmit={handleSaveCustom}
            className="w-full max-w-md bg-[#080e1e] border-2 border-cosmic-gold rounded-3xl p-5 sm:p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h4 className="text-sm font-bold text-cosmic-gold flex items-center gap-2 font-serif">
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
                className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-xs text-slate-300 block mb-1">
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
                  className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">
                  {language === 'or' ? 'ପିନ୍‌କୋଡ୍' : language === 'hi' ? 'पिनकोड' : 'PIN Code'}
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder={language === 'or' ? 'ଯଥା: ୭୫୨୦୦୧' : language === 'hi' ? 'जैसे: ११०००१' : 'e.g. 110001'}
                  value={customPincode}
                  onChange={(e) => setCustomPincode(e.target.value)}
                  className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none"
                />
              </div>
            </div>

            {/* State + District Preset Selectors (All 36 States/UTs & 778 Districts) */}
            {statesList.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">
                    {language === 'or' ? 'ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ' : language === 'hi' ? 'राज्य / केंद्रशासित प्रदेश' : 'State / UT (All 36)'}
                  </label>
                  <select
                    value={customStateEn}
                    onChange={(e) => setCustomStateEn(e.target.value)}
                    className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-2.5 py-2 text-xs text-slate-100 focus:outline-none cursor-pointer"
                  >
                    {statesList.map(st => (
                      <option key={st.en} value={st.en} className="bg-cosmic-950 text-slate-100">
                        {st[language]} ({st.en})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-300 block mb-1">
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
                    className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-2.5 py-2 text-xs text-slate-100 focus:outline-none cursor-pointer"
                  >
                    <option value="" className="bg-cosmic-950 text-slate-400">
                      {language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ...' : language === 'hi' ? 'ज़िला चुनें...' : 'Pick district centroid...'}
                    </option>
                    {districtsList.map(d => (
                      <option key={d.en} value={d.en} className="bg-cosmic-950 text-slate-100">
                        {d[language]} ({d.en})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs text-slate-300 block mb-1">
                {language === 'or' ? 'ଜିଲ୍ଲା ନାମ' : language === 'hi' ? 'ज़िला' : 'District / Region'}
              </label>
              <input
                type="text"
                placeholder={language === 'or' ? 'ଯଥା: ପୁରୀ, ପାଟନା, ବାରଣାସୀ, ଜୟପୁର...' : language === 'hi' ? 'जैसे: जयपुर, पटना, वाराणसी, पुणे...' : 'e.g. Jaipur, Varanasi, Patna, Pune...'}
                value={customDistrict}
                onChange={(e) => setCustomDistrict(e.target.value)}
                className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-300 block mb-1">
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
                  className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">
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
                  className="w-full bg-cosmic-900 border border-slate-700 focus:border-cosmic-gold rounded-xl px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={handleAutoFillCustom}
                disabled={customLookupBusy || (!customPincode.trim() && !customName.trim())}
                className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {customLookupBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Compass className="w-3.5 h-3.5 text-sky-300" />}
                <span>
                  {language === 'or'
                    ? 'ପିନ୍‌କୋଡ୍ / ସହରରୁ ସଠିକ୍ ସ୍ଥାନ ଅଫ୍‌ଲାଇନ୍ ପୂରଣ କରନ୍ତୁ'
                    : language === 'hi'
                    ? 'पिनकोड / शहर से सटीक स्थान ऑफ़लाइन भरें'
                    : 'Auto-Fill Real Coords from PIN / Town (Offline)'}
                </span>
              </button>
              {customLookupStatus && (
                <p className="text-[11px] font-semibold text-emerald-300 text-center mt-1.5">{customLookupStatus}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                {language === 'or' ? 'ବାତିଲ୍' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-cosmic-gold hover:bg-yellow-400 text-cosmic-950 rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer"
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