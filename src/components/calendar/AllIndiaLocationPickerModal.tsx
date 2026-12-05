import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  buildDistrictLocationId,
  formatCityWithState,
  formatOdiaNum,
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
  searchPanIndiaOfflineAsync,
  type GeoTrilingualLabel,
  type IndiaDistrictCentroid,
} from '../../core/geo/indiaOfflineSearch';
import { getRepresentativeLocationForState } from '../../core/geo/mobileLocationService';
import { MapPin, Navigation, Search, X, CheckCircle2, Globe2, Landmark } from 'lucide-react';

interface AllIndiaLocationPickerModalProps {
  open: boolean;
  onClose: () => void;
  language: 'or' | 'hi' | 'en';
  currentLocation: OdishaCityLocation;
  onSelectLocation: (loc: OdishaCityLocation) => void;
  onDetectGPS?: () => void;
  isLocatingGPS?: boolean;
  /** 'pin': focused 6-digit PIN Code lookup modal (when State & District dropdowns are already visible outside). 'full': includes 36-State & 778-District browser. */
  mode?: 'full' | 'pin';
}

export const AllIndiaLocationPickerModal: React.FC<AllIndiaLocationPickerModalProps> = ({
  open,
  onClose,
  language,
  currentLocation,
  onSelectLocation,
  onDetectGPS,
  isLocatingGPS = false,
  mode = 'full',
}) => {
  const isPinOnly = mode === 'pin';
  const fmtModalNum = (val: string | number): string => {
    const s = String(val);
    if (language === 'or') return formatOdiaNum(s);
    if (language === 'hi') return s.replace(/[0-9]/g, (d) => '०१२३४५६७८९'[Number(d)]);
    return s;
  };
  const latLabel = (lat: number): string =>
    `${fmtModalNum(Math.abs(lat).toFixed(2))}°${
      language === 'or' ? (lat >= 0 ? 'ଉ' : 'ଦ') : language === 'hi' ? (lat >= 0 ? 'उ.' : 'द.') : lat >= 0 ? 'N' : 'S'
    }`;
  const lonLabel = (lon: number): string =>
    `${fmtModalNum(Math.abs(lon).toFixed(2))}°${
      language === 'or' ? (lon >= 0 ? 'ପୂ' : 'ପ') : language === 'hi' ? (lon >= 0 ? 'पू.' : 'प.') : lon >= 0 ? 'E' : 'W'
    }`;
  const statesList: GeoTrilingualLabel[] = useMemo(() => getAllIndiaStatesSync(), []);
  const totalDistrictsCount = OFFICIAL_TOTAL_DISTRICTS_COUNT;

  const [query, setQuery] = useState<string>('');
  const [selectedStateEn, setSelectedStateEn] = useState<string>(() => {
    const inferred = inferStateFromLocation(currentLocation);
    return statesList.some((s) => s.en === inferred) ? inferred : 'Odisha';
  });
  const [searchResults, setSearchResults] = useState<PlaceLocation[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Sync active state tab and clear stale input whenever modal opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setSearchResults([]);
      const inferred = inferStateFromLocation(currentLocation);
      setSelectedStateEn(statesList.some((s) => s.en === inferred) ? inferred : 'Odisha');
    }
  }, [open, currentLocation, statesList]);

  // 0ms synchronous districts lookup for the selected state (zero async spinner or race condition!)
  const districts: IndiaDistrictCentroid[] = useMemo(
    () => getDistrictsForStateSync(selectedStateEn),
    [selectedStateEn]
  );

  // Lock body scroll smoothly while open
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Escape key closes modal cleanly
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Instant Pan-India offline search (0ms trigger on complete 6-digit PIN, 90ms debounce on partial input)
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
    const delayMs = /^[0-9\u0B66-\u0B6F\u0966-\u096F]{6}$/.test(q) ? 0 : 90;
    const timer = setTimeout(() => {
      searchPanIndiaOfflineAsync(q, 24)
        .then((res) => {
          if (!cancelled) setSearchResults(res);
        })
        .finally(() => {
          if (!cancelled) setIsSearching(false);
        });
    }, delayMs);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, isPinOnly]);

  if (!open) return null;

  const selectedStateObj =
    statesList.find((s) => s.en === selectedStateEn) ||
    getStateTrilingualLabelSync(selectedStateEn);

  const currentActiveStateEn = inferStateFromLocation(currentLocation);
  const currentActiveStateLabel = getStateTrilingualName(currentActiveStateEn);
  const currentActiveDisplay = formatCityWithState(
    currentLocation[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'],
    currentActiveStateLabel[language]
  );

  const handleApplyWholeState = (stateEn: string) => {
    const rep = getRepresentativeLocationForState(stateEn);
    onSelectLocation(rep);
    onClose();
  };

  const handleChooseDistrict = (dist: IndiaDistrictCentroid) => {
    const stObj = getStateTrilingualLabelSync(dist.stateEn);
    const isSameStateName = dist.en.trim().toLowerCase() === stObj.en.trim().toLowerCase();
    const loc: OdishaCityLocation = {
      id: buildDistrictLocationId(dist.stateEn, dist.en),
      nameOr: isSameStateName ? dist.or : `${dist.or} (${stObj.or})`,
      nameHi: isSameStateName ? dist.hi : `${dist.hi} (${stObj.hi})`,
      nameEn: isSameStateName ? dist.en : `${dist.en} (${stObj.en})`,
      lat: dist.lat,
      lon: dist.lon,
      districtOr: dist.or,
      stateEn: dist.stateEn,
    };
    onSelectLocation(loc);
    onClose();
  };

  const handleChooseSearchPlace = (place: PlaceLocation) => {
    const pinSuffixOr = place.pincode ? ` • ${place.pincode}` : '';
    const pinSuffixHi = place.pincode ? ` • ${place.pincode}` : '';
    const pinSuffixEn = place.pincode ? ` • PIN ${place.pincode}` : '';
    const nameLower = place.name.en.trim().toLowerCase();
    const hasDistinctDistrict = Boolean(
      place.district && place.district.en.trim().toLowerCase() !== nameLower
    );
    const hasDistinctState = Boolean(
      place.state?.en &&
        place.state.en.trim().toLowerCase() !== nameLower &&
        (!place.district || place.state.en.trim().toLowerCase() !== place.district.en.trim().toLowerCase())
    );

    const formatPlaceLabel = (
      lang: 'or' | 'hi' | 'en',
      suffix: string
    ): string => {
      const base = place.name[lang];
      const stName = place.state?.[lang] || '';
      if (hasDistinctDistrict && place.district) {
        const distPart = `${base} (${place.district[lang]})`;
        return hasDistinctState && stName
          ? `${distPart}, ${stName}${suffix}`
          : `${distPart}${suffix}`;
      }
      if (hasDistinctState && stName) {
        return `${base} (${stName})${suffix}`;
      }
      return `${base}${suffix}`;
    };

    const loc: OdishaCityLocation = {
      id: place.id,
      nameOr: formatPlaceLabel('or', pinSuffixOr),
      nameHi: formatPlaceLabel('hi', pinSuffixHi),
      nameEn: formatPlaceLabel('en', pinSuffixEn),
      lat: place.latitude,
      lon: place.longitude,
      districtOr: place.district?.or || place.state.or,
      stateEn: place.state.en,
    };
    onSelectLocation(loc);
    onClose();
  };

  const dialogNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isPinOnly ? 'PIN Code Location Picker' : 'All-India State and District Location Picker'}
      className="fixed inset-0 z-[99998] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`bg-[#080d1f] border-2 border-amber-500/60 rounded-2xl shadow-2xl w-full ${isPinOnly ? 'max-w-xl' : 'max-w-4xl'} max-h-[90vh] flex flex-col overflow-hidden text-slate-100`}>
        {/* Top Modal Header */}
        <div className="shrink-0 p-3.5 sm:p-4 border-b border-slate-800 bg-gradient-to-r from-[#0b132b] via-[#111c3a] to-[#0b132b] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-amber-300 font-serif flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">
                {isPinOnly
                  ? language === 'or'
                    ? '୬-ଅଙ୍କ PIN କୋଡ୍ ଦ୍ୱାରା ସ୍ଥାନ ବାଛନ୍ତୁ'
                    : language === 'hi'
                    ? '6-अंक पिनकोड द्वारा स्थान चुनें'
                    : 'Enter 6-Digit PIN Code'
                  : language === 'or'
                  ? 'ସମଗ୍ର ଭାରତ ରାଜ୍ୟ, ଜିଲ୍ଲା ଓ PIN ଚୟନ'
                  : language === 'hi'
                  ? 'अखिल भारतीय राज्य, ज़िला व पिनकोड चुनें'
                  : 'All-India State, District & PIN Picker'}
              </span>
            </h3>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isPinOnly
                ? language === 'or'
                  ? '୧୯,୨୩୮ ଭାରତୀୟ ପୋଷ୍ଟ ଅଫିସ୍ ପିନକୋଡ୍ • ୧୦୦% ଅଫଲାଇନ୍ ସୂର୍ଯ୍ୟୋଦୟ ଓ ତିଥି ଗଣନା'
                  : language === 'hi'
                  ? '19,238 भारतीय डाक पिनकोड • 100% ऑफ़लाइन सूर्योदय व तिथि गणना'
                  : '19,238 Indian Postal PIN Codes • 100% Offline Sunrise & Tithi Calculation'
                : language === 'or'
                ? `୩୬ ରାଜ୍ୟ/UT • ${formatOdiaNum(totalDistrictsCount)} ଜିଲ୍ଲା • ୧୯,୨୩୮ ପିନକୋଡ୍ (୧୦୦% ଅଫଲାଇନ୍ ଓ ପ୍ରାମାଣିକ)`
                : language === 'hi'
                ? `36 राज्य/UT • ${totalDistrictsCount} ज़िले • 19,238 पिनकोड (100% ऑफ़लाइन व प्रामाणिक)`
                : `36 States/UTs • ${totalDistrictsCount} Districts • 19,238 PIN Codes (100% Offline & Authentic)`}
            </p>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            {onDetectGPS && (
              <button
                type="button"
                onClick={() => {
                  onDetectGPS();
                  onClose();
                }}
                disabled={isLocatingGPS}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Navigation className={`w-3.5 h-3.5 ${isLocatingGPS ? 'animate-spin' : ''}`} />
                <span>
                  {language === 'or'
                    ? 'ମୋବାଇଲ୍ GPS'
                    : language === 'hi'
                    ? 'लाइव GPS'
                    : 'Use Live GPS'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close District Picker"
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-900/80 border border-slate-700 text-slate-200 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Input + Active Location Bar (Always Shows City + State!) */}
        <div className="shrink-0 p-3 border-b border-slate-800 bg-[#060a18] space-y-2">
          <form
            className="relative flex items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const q = query.trim();
              if (!q) return;
              if (searchResults.length > 0) {
                handleChooseSearchPlace(searchResults[0]);
                return;
              }
              setIsSearching(true);
              try {
                const hits = await searchPanIndiaOfflineAsync(q, 24);
                setSearchResults(hits);
                if (hits.length === 1) {
                  handleChooseSearchPlace(hits[0]);
                }
              } finally {
                setIsSearching(false);
              }
            }}
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid={isPinOnly ? 'pin-modal-input' : 'location-modal-search-input'}
                inputMode={isPinOnly ? 'numeric' : 'text'}
                maxLength={isPinOnly ? 6 : 80}
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  if (isPinOnly) {
                    const pinOnly = val.replace(/[^0-9\u0B66-\u0B6F\u0966-\u096F]/g, '').slice(0, 6);
                    setQuery(pinOnly);
                  } else {
                    setQuery(val);
                  }
                }}
                placeholder={
                  isPinOnly
                    ? language === 'or'
                      ? '୬-ଅଙ୍କ PIN କୋଡ୍ ଲେଖନ୍ତୁ (ଯଥା: ୧୧୦୦୦୧, ୭୫୨୦୦୧)...'
                      : language === 'hi'
                      ? '6-अंक पिनकोड लिखें (जैसे: ११०००१, ४००००१, ७५२००१)...'
                      : 'Enter 6-digit PIN Code (e.g. 110001, 400001, 752001)...'
                    : language === 'or'
                    ? 'ଜିଲ୍ଲା, ସହର, ଗ୍ରାମ କିମ୍ବା ୬-ଅଙ୍କ PIN (ଯଥା: ୧୧୦୦୦୧, ୪୦୦୦୦୧, ୭୫୨୦୦୧) ଖୋଜନ୍ତୁ...'
                    : language === 'hi'
                    ? 'ज़िला, शहर, गाँव या 6-अंक पिनकोड (जैसे: ११०००१, ४००००१, २२१००१) खोजें...'
                    : 'Search District, City, Town or 6-digit PIN (e.g., 110001, 400001, 752001)...'
                }
                className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 text-xs sm:text-sm text-white font-mono placeholder:font-sans placeholder-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {isPinOnly && (
              <button
                type="submit"
                data-testid="pin-modal-submit-btn"
                disabled={query.trim().length < 2}
                className="px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-black text-xs cursor-pointer shrink-0 transition-colors"
              >
                {language === 'or' ? 'ଖୋଜନ୍ତୁ' : language === 'hi' ? 'खोजें' : 'Find PIN'}
              </button>
            )}
          </form>

          <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300">
            <span className="flex items-center gap-1.5 truncate font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {language === 'or' ? 'ବର୍ତ୍ତମାନ ସ୍ଥାନ ଓ ରାଜ୍ୟ:' : language === 'hi' ? 'वर्तमान स्थान व राज्य:' : 'Active Place & State:'}{' '}
                <strong className="text-white">{currentActiveDisplay}</strong>
              </span>
            </span>
            <span className="font-mono text-[10px] text-cyan-300 shrink-0">
              {latLabel(currentLocation.lat)}, {lonLabel(currentLocation.lon)}
            </span>
          </div>
        </div>

        {/* Main Content: PIN Results / Prompt (when mode='pin') OR Search + 2-Column State->District Browser */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col md:flex-row">
          {(query.trim() && (!isPinOnly || query.trim().length >= 2)) ? (
            <div className="flex-1 overflow-y-auto cosmic-visible-scrollbar p-3 space-y-1.5">
              {isSearching ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  {language === 'or' ? 'ଖୋଜାଯାଉଛି...' : language === 'hi' ? 'खोज रहे हैं...' : 'Searching offline India catalog...'}
                </div>
              ) : searchResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {searchResults.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handleChooseSearchPlace(place)}
                      className="text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-amber-500/15 border border-slate-700/80 hover:border-amber-400/60 transition-all cursor-pointer flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {place.name[language]}
                        </div>
                        <div className="text-[10.5px] text-amber-200/90 font-semibold truncate">
                          {Array.from(
                            new Set(
                              [place.district?.[language], place.state[language], place.pincode]
                                .filter((v): v is string => Boolean(v))
                            )
                          ).join(' • ')}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                        {latLabel(place.latitude)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  {isPinOnly
                    ? language === 'or'
                      ? `PIN "${query}" ଅଫଲାଇନ୍ ପୋଷ୍ଟାଲ୍ ତାଲିକାରେ ମିଳିଲା ନାହିଁ — ଦୟାକରି ଠିକ୍ ୬-ଅଙ୍କ PIN ଦିଅନ୍ତୁ।`
                      : language === 'hi'
                      ? `पिनकोड "${query}" ऑफ़लाइन डाक सूची में नहीं मिला — कृपया सही 6-अंक पिनकोड डालें।`
                      : `PIN "${query}" was not found in the offline Postal Directory — please verify the 6-digit PIN.`
                    : language === 'or'
                    ? 'କୌଣସି ସ୍ଥାନ ମିଳିଲା ନାହିଁ — ଦୟାକରି ଇଂରାଜୀ ବନାନ କିମ୍ବା ୬-ଅଙ୍କ PIN ଚେଷ୍ଟା କରନ୍ତୁ।'
                    : language === 'hi'
                    ? 'कोई स्थान नहीं मिला — कृपया अंग्रेज़ी नाम या 6-अंक पिनकोड लिखें।'
                    : 'No matching location found — try another town, district, or 6-digit PIN.'}
                </div>
              )}
            </div>
          ) : isPinOnly ? (
            <div className="flex-1 overflow-y-auto cosmic-visible-scrollbar p-5 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <MapPin className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-xs sm:text-sm font-bold text-slate-100">
                  {language === 'or'
                    ? 'ନିଜ ଗ୍ରାମ ବା ପୋଷ୍ଟ ଅଫିସ୍ ର ୬-ଅଙ୍କ PIN କୋଡ୍ ଟାଇପ୍ କରନ୍ତୁ'
                    : language === 'hi'
                    ? 'अपने गाँव या डाकघर का 6-अंक पिनकोड टाइप करें'
                    : 'Type your 6-digit Post Office / Village PIN Code above'}
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {language === 'or'
                    ? 'ଆପଣଙ୍କ PIN ଅନୁଯାୟୀ ରାଜ୍ୟ, ଜିଲ୍ଲା ଏବଂ ସଠିକ୍ ସୂର୍ଯ୍ୟୋଦୟ/ସୂର୍ଯ୍ୟାସ୍ତ ସମୟ ସ୍ୱୟଂଚାଳିତ ଭାବେ ସେଟ୍ ହୋଇଯିବ। (ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ସିଧାସଳଖ ଉପର ତାଲିକାରୁ ମଧ୍ୟ ବାଛିପାରିବେ।)'
                    : language === 'hi'
                    ? 'आपके पिनकोड से राज्य, ज़िला और सटीक सूर्योदय/सूर्यास्त व तिथि अपने आप सेट हो जाएगी। (राज्य व ज़िला ऊपर ड्रॉपडाउन से भी सीधे चुन सकते हैं।)'
                    : 'Selecting a PIN result automatically syncs the exact State, District, and Village/Town Latitude-Longitude for accurate Panchang timing.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* States Column (All 36 States/UTs — 0ms Synchronous, Never Hangs!) */}
              <div
                data-testid="modal-states-list"
                className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-[#050914] overflow-x-auto md:overflow-y-auto cosmic-visible-scrollbar p-2 flex md:flex-col gap-1.5 max-h-[155px] md:max-h-none"
              >
                <div className="hidden md:flex items-center gap-1.5 px-2 py-1 text-[10.5px] font-black uppercase tracking-wider text-amber-300">
                  <Landmark className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {language === 'or'
                      ? '୧. ରାଜ୍ୟ / UT ବାଛନ୍ତୁ (୩୬)'
                      : language === 'hi'
                      ? '1. राज्य / UT चुनें (36)'
                      : '1. Select State / UT (36)'}
                  </span>
                </div>
                {statesList.map((st) => {
                  const active = st.en === selectedStateEn;
                  return (
                    <button
                      key={st.en}
                      type="button"
                      onClick={() => setSelectedStateEn(st.en)}
                      className={`text-left px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap md:whitespace-normal transition-all cursor-pointer border shrink-0 ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {st[language]}
                    </button>
                  );
                })}
              </div>

              {/* Districts Grid + 1-Click Direct State Apply */}
              <div className="flex-1 min-h-0 overflow-y-auto cosmic-visible-scrollbar p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-slate-800/80">
                  <div className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      {selectedStateObj[language]} ({fmtModalNum(districts.length)}{' '}
                      {language === 'or' ? 'ଜିଲ୍ଲା' : language === 'hi' ? 'ज़िले' : 'Districts'})
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid="modal-apply-state-btn"
                    onClick={() => handleApplyWholeState(selectedStateEn)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-[11px] transition-all cursor-pointer shadow-sm active:scale-95"
                  >
                    ✓{' '}
                    {language === 'or'
                      ? `${selectedStateObj.or} କ୍ୟାଲେଣ୍ଡର ଲାଗୁ କରନ୍ତୁ`
                      : language === 'hi'
                      ? `${selectedStateObj.hi} कैलेंडर लागू करें`
                      : `Use ${selectedStateObj.en} State Calendar`}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {districts.map((d) => (
                    <button
                      key={`${d.stateEn}-${d.en}`}
                      type="button"
                      onClick={() => handleChooseDistrict(d)}
                      className="text-left p-2.5 rounded-xl bg-slate-900/80 hover:bg-amber-500/15 border border-slate-700/80 hover:border-amber-400/60 transition-all cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-bold text-slate-100 truncate">{d[language]}</span>
                      <span className="text-[9.5px] font-mono text-cyan-300 shrink-0">
                        {fmtModalNum(d.lat.toFixed(1))}°,{fmtModalNum(d.lon.toFixed(1))}°
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Attribution */}
        <div className="shrink-0 px-3.5 py-2 border-t border-slate-800 bg-[#050914] text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <span>
            {language === 'or'
              ? 'GeoNames CC BY 4.0 ଅଫଲାଇନ୍ ଡାଟାବେସ୍ • ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି, ମୁହୂର୍ତ୍ତ ଓ ପ୍ରିଣ୍ଟ ପ୍ରକୃତ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମାରୁ ଗଣିତ (₹୦ API ଖର୍ଚ୍ଚ)'
              : language === 'hi'
              ? 'GeoNames CC BY 4.0 ऑफ़लाइन डेटाबेस • सूर्योदय, तिथि, मुहूर्त एवं प्रिंट वास्तविक अक्षांश-देशांतर से गणित (₹0 API खर्च)'
              : 'GeoNames CC BY 4.0 Offline Database • Sunrise, Sunset, Tithi, Muhurta & Wall Calendar Print dynamically calculated from exact Lat/Lon (₹0 API Cost)'}
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialogNode, document.body) : dialogNode;
};
