import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../localization/i18n';
import {
  PlaceLocation,
  searchLocalLocations,
  searchAllIndiaLocationsAsync,
  findNearestAllIndiaLocationAsync,
  saveCustomLocation,
  ODISHA_COMPREHENSIVE_LOCATIONS,
} from '../../core/jataka/odisha_geography_db';
import {
  getAllIndiaStatesAsync,
  getDistrictsForStateAsync,
  GeoTrilingualLabel,
  IndiaDistrictCentroid,
  INDIA_STATE_I18N,
} from '../../core/geo/indiaOfflineSearch';
import { transliterateName } from '../../localization/nameTransliteration';
import { requestMobileGPSLocation } from '../../core/geo/mobileLocationService';
import { DistrictBrowseSheet } from '../calendar/DistrictBrowseSheet';
import { guessBirthZone, isInIndiaBounds, zoneStandardOffsetHours } from '../../core/geo/birthTimeZone';
import { ChevronLeft, ChevronRight, MapPin, Search, Loader2, Navigation, X, Clock, PlusCircle, Check, Edit3, Globe, Sparkles, Building2, Compass, AlertCircle } from 'lucide-react';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_OD = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଅପ୍ରେଲ', 'ମଇ', 'ଜୁନ', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
const MONTHS_HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_OD = ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି'];
const DOW_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

const parseDate = (s: string): { y: number; m: number; d: number } => {
  const p = (s || '').split('-');
  return { y: Number(p[0]) || 1990, m: (Number(p[1]) || 1) - 1, d: Number(p[2]) || 1 };
};

/** ============ ADVANCE DATE PICKER (calendar popup, Odia/Hi/En) ============ */
export const MilanDatePicker: React.FC<{ value: string; onChange: (v: string) => void; empty?: boolean }> = ({ value, onChange, empty = false }) => {
  const { language, formatNumber } = useI18n();
  const init = parseDate(value);
  const [open, setOpen] = useState(false);
  // A blank picker (new user) opens the calendar on a neutral year, never on a made-up birth date.
  const [view, setView] = useState(() => (empty ? { y: 1995, m: 0 } : { y: init.y, m: init.m }));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const months = language === 'or' ? MONTHS_OD : language === 'hi' ? MONTHS_HI : MONTHS;
  const dow = language === 'or' ? DOW_OD : language === 'hi' ? DOW_HI : DOW;

  const firstDow = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const sel = parseDate(value);
  const display = `${String(sel.d).padStart(2, '0')}/${String(sel.m + 1).padStart(2, '0')}/${sel.y}`;
  const [typed, setTyped] = useState(() => (empty ? '' : formatNumber(display)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const s = parseDate(value);
    const fmt = `${String(s.d).padStart(2, '0')}/${String(s.m + 1).padStart(2, '0')}/${s.y}`;
    if (empty) {
      if (!focused) setTyped('');
      return;
    }
    if (!focused) setTyped(formatNumber(fmt));
    // Sync calendar view so a typed date also updates the open calendar month/year
    setView(v => (v.y === s.y && v.m === s.m) ? v : { y: s.y, m: s.m });
  }, [value, language, focused, formatNumber, empty]);

  // Direct typing: accept DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD (also converts Odia/Hindi digits)
  const commitTyped = (raw: string) => {
    const normalized = raw
      .replace(/[୦-୯]/g, ch => String(ch.charCodeAt(0) - 0x0b66))
      .replace(/[०-९]/g, ch => String(ch.charCodeAt(0) - 0x0966));
    const cleaned = normalized.replace(/[^0-9]/g, '');
    let y = 0, m = 0, d = 0;
    if (cleaned.length === 8) {
      if (normalized.indexOf('-') === 4 || /^\d{4}[-\/]/.test(normalized)) { y = +cleaned.slice(0, 4); m = +cleaned.slice(4, 6); d = +cleaned.slice(6, 8); }
      else { d = +cleaned.slice(0, 2); m = +cleaned.slice(2, 4); y = +cleaned.slice(4, 8); }
    }
    const maxDay = (y >= 1900 && y <= 2150 && m >= 1 && m <= 12) ? new Date(y, m, 0).getDate() : 0;
    if (y >= 1900 && y <= 2150 && m >= 1 && m <= 12 && d >= 1 && d <= maxDay) {
      onChange(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
      setTyped(formatNumber(`${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`));
    } else if (empty) {
      setTyped(raw.trim() ? raw : '');
    } else {
      const s = parseDate(value);
      setTyped(formatNumber(`${String(s.d).padStart(2, '0')}/${String(s.m + 1).padStart(2, '0')}/${s.y}`));
    }
  };

  const pick = (d: number) => {
    onChange(`${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    setOpen(false);
  };

  const goToday = () => {
    const n = new Date();
    setView({ y: n.getFullYear(), m: n.getMonth() });
    onChange(`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`);
    setOpen(false);
  };

  const years = useMemo(() => Array.from({ length: 251 }, (_, i) => 1900 + i), []);

  return (
    <div className="relative" ref={ref}>
      <div className="flex items-center gap-1">
        <input
          type="text" value={typed} inputMode="numeric" placeholder="DD/MM/YYYY" maxLength={10}
          onFocus={() => setFocused(true)}
          onChange={e => setTyped(e.target.value)}
          onBlur={e => { setFocused(false); commitTyped(e.target.value); }}
          onKeyDown={e => { if (e.key === 'Enter') { (e.target as HTMLInputElement).blur(); } }}
          data-testid="milan-date-input"
          className="min-h-[2.75rem] flex-1 min-w-0 bg-dj-surface-2 border border-dj-line focus:border-dj-accent/60 rounded-xl px-2.5 py-2.5 text-[0.875rem] text-dj-text font-bold text-center placeholder:text-dj-muted placeholder:font-semibold focus:outline-none"
        />
        <button type="button" onClick={() => setOpen(o => !o)} title={language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ଖୋଲନ୍ତୁ' : language === 'hi' ? 'कैलेंडर खोलें' : 'Open calendar'} className="flex h-11 w-11 shrink-0 items-center justify-center bg-dj-surface-2 border border-dj-line hover:border-dj-accent/60 rounded-xl text-dj-accent focus:outline-none">
          📅
        </button>
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-64 bg-dj-surface-2 border border-dj-accent/40 rounded-2xl p-3 shadow-2xl">
          {/* Year + Month quick nav */}
          <div className="flex items-center justify-between gap-1 mb-2">
            <button type="button" onClick={() => setView(v => ({ ...v, y: v.y - 1 }))} title="Previous year" className="p-1 rounded-lg hover:bg-dj-line/40 text-dj-accent text-xs font-black">«</button>
            <button type="button" onClick={() => setView(v => v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 })} title="Previous month" className="p-1 rounded-lg hover:bg-dj-line/40 text-dj-accent"><ChevronLeft className="w-4 h-4" /></button>
            <div className="flex items-center gap-1">
              <select value={view.m} onChange={e => setView(v => ({ ...v, m: Number(e.target.value) }))} aria-label="Month"
                className="bg-dj-surface-2 border border-dj-line rounded-lg px-1 py-1 text-[11px] text-dj-text font-bold focus:outline-none focus:border-dj-accent/60">
                {months.map((mn, i) => <option key={i} value={i}>{mn}</option>)}
              </select>
              <select value={view.y} onChange={e => setView(v => ({ ...v, y: Number(e.target.value) }))} aria-label="Year"
                className="bg-dj-surface-2 border border-dj-line rounded-lg px-1 py-1 text-[11px] text-dj-text font-bold focus:outline-none focus:border-dj-accent/60">
                {years.map(y => <option key={y} value={y}>{formatNumber(y)}</option>)}
              </select>
            </div>
            <button type="button" onClick={() => setView(v => v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 })} title="Next month" className="p-1 rounded-lg hover:bg-dj-line/40 text-dj-accent"><ChevronRight className="w-4 h-4" /></button>
            <button type="button" onClick={() => setView(v => ({ ...v, y: v.y + 1 }))} title="Next year" className="p-1 rounded-lg hover:bg-dj-line/40 text-dj-accent text-xs font-black">»</button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {dow.map(w => <div key={w} className="text-[0.6875rem] text-dj-muted text-center font-bold">{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((c, i) => (
              <button key={i} type="button" disabled={!c} onClick={() => c && pick(c)}
                className={`h-9 rounded-lg text-[0.75rem] font-bold transition-colors ${
                  !c ? 'invisible' :
                  !empty && sel.y === view.y && sel.m === view.m && sel.d === c ? 'bg-dj-accent text-dj-on-accent' :
                  'text-dj-text hover:bg-dj-accent/30'
                }`}>{c ? formatNumber(c) : ''}</button>
            ))}
          </div>
          <button type="button" onClick={goToday} className="mt-2 w-full py-1.5 rounded-lg bg-dj-accent/15 border border-dj-accent/40 text-dj-accent text-[11px] font-black hover:bg-dj-accent/25">
            {language === 'or' ? 'ଆଜି' : language === 'hi' ? 'आज' : 'Today'}
          </button>
        </div>
      )}
    </div>
  );
};


/** ============ ADVANCE TIME PICKER (hour/min/sec/AM-PM) ============ */
export const MilanTimePicker: React.FC<{ value: string; onChange: (v: string) => void; empty?: boolean }> = ({ value, onChange, empty = false }) => {
  const { language, formatNumber } = useI18n();
  const tokens = (value || '12:00:00').split(':').map(Number);
  const h24 = Number.isFinite(tokens[0]) && tokens[0] >= 0 && tokens[0] <= 23 ? Math.trunc(tokens[0]) : 12;
  const dispM = Number.isFinite(tokens[1]) && tokens[1] >= 0 && tokens[1] <= 59 ? Math.trunc(tokens[1]) : 0;
  const dispS = Number.isFinite(tokens[2]) && tokens[2] >= 0 && tokens[2] <= 59 ? Math.trunc(tokens[2]) : 0;
  const isPM = h24 >= 12;
  const dispH = h24 % 12 === 0 ? 12 : h24 % 12;

  const setTime = (h12: number, minute: number, second: number, pm: boolean) => {
    let h = h12 % 12;
    if (pm) h += 12;
    onChange(`${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`);
  };

  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minsAndSecs = Array.from({ length: 60 }, (_, i) => i);
  const label = {
    h: language === 'or' ? 'ଘଣ୍ଟା' : language === 'hi' ? 'घंटा' : 'Hr',
    m: language === 'or' ? 'ମିନିଟ' : language === 'hi' ? 'मिनट' : 'Min',
    s: language === 'or' ? 'ସେକେଣ୍ଡ' : language === 'hi' ? 'सेकंड' : 'Sec',
  };

  // Authentic Vedic Prahar / Time-of-Day indicator from exact 24h hour (clarifies Night/Midnight/Morning/Afternoon/Evening alongside AM/PM!)
  const praharLabel = (() => {
    if (h24 < 4) return language === 'or' ? 'ମଧ୍ୟରାତ୍ରି (AM)' : language === 'hi' ? 'मध्यरात्रि (AM)' : 'Late Night (AM)';
    if (h24 < 6) return language === 'or' ? 'ପ୍ରତ୍ୟୁଷ / ବ୍ରାହ୍ମ (AM)' : language === 'hi' ? 'ब्रह्म मुहूर्त / प्रातः (AM)' : 'Dawn (AM)';
    if (h24 < 12) return language === 'or' ? 'ପ୍ରାତଃ / ପୂର୍ବାହ୍ନ (AM)' : language === 'hi' ? 'प्रातः / पूर्वाह्न (AM)' : 'Morning (AM)';
    if (h24 < 16) return language === 'or' ? 'ମଧ୍ୟାହ୍ନ / ଅପରାହ୍ନ (PM)' : language === 'hi' ? 'मध्याह्न / अपराह्न (PM)' : 'Afternoon (PM)';
    if (h24 < 19) return language === 'or' ? 'ସନ୍ଧ୍ୟା / ସାୟଂକାଳ (PM)' : language === 'hi' ? 'संध्या / सायंकाल (PM)' : 'Evening (PM)';
    return language === 'or' ? 'ରାତ୍ରି (PM)' : language === 'hi' ? 'रात्रि (PM)' : 'Night (PM)';
  })();

  return (
    <div className="w-full min-w-0 rounded-xl border border-dj-line bg-dj-surface-2 px-2 py-2">
      <div className="flex min-w-0 items-center gap-1">
        <Clock className="h-3.5 w-3.5 shrink-0 text-dj-accent" />
        <div className="flex min-w-0 flex-1 flex-wrap sm:flex-nowrap items-center gap-1">
          <select
            data-testid="milan-time-hour"
            value={empty ? '' : dispH}
            onChange={e => setTime(Number(e.target.value), dispM, dispS, isPM)}
            aria-label={label.h}
            className="h-11 min-w-[3.25rem] shrink-0 rounded-lg border border-dj-line bg-dj-surface-2 px-1.5 text-[0.875rem] font-bold text-dj-text focus:border-dj-accent/60 focus:outline-none cursor-pointer"
          >
            {empty && <option value="" disabled>--</option>}
            {hours.map(h => <option key={h} value={h}>{formatNumber(String(h).padStart(2, '0'))}</option>)}
          </select>
          <span className="shrink-0 text-dj-accent font-black">:</span>
          <select
            data-testid="milan-time-minute"
            value={empty ? '' : dispM}
            onChange={e => setTime(dispH, Number(e.target.value), dispS, isPM)}
            aria-label={label.m}
            className="h-11 min-w-[3.25rem] shrink-0 rounded-lg border border-dj-line bg-dj-surface-2 px-1.5 text-[0.875rem] font-bold text-dj-text focus:border-dj-accent/60 focus:outline-none cursor-pointer"
          >
            {empty && <option value="" disabled>--</option>}
            {minsAndSecs.map(m => <option key={m} value={m}>{formatNumber(String(m).padStart(2, '0'))}</option>)}
          </select>
          <span className="shrink-0 text-dj-accent font-black">:</span>
          <select
            data-testid="milan-time-second"
            value={empty ? '' : dispS}
            onChange={e => setTime(dispH, dispM, Number(e.target.value), isPM)}
            aria-label={label.s}
            title={language === 'or' ? 'ସେକେଣ୍ଡ (୦୦–୫୯)' : language === 'hi' ? 'सेकंड (००–५९)' : 'Seconds (00–59)'}
            className="h-11 min-w-[3.25rem] shrink-0 rounded-lg border border-dj-accent/35 bg-dj-surface-2 px-1.5 text-[0.875rem] font-bold text-dj-accent focus:border-dj-accent/60 focus:outline-none cursor-pointer"
          >
            {empty && <option value="" disabled>--</option>}
            {minsAndSecs.map(s => <option key={s} value={s}>{formatNumber(String(s).padStart(2, '0'))}</option>)}
          </select>
          <div className="ml-auto flex shrink-0 overflow-hidden rounded-lg border border-dj-line">
            <button type="button" onClick={() => setTime(dispH, dispM, dispS, false)} title="AM (00:00–11:59)" className={`min-h-[2.75rem] px-2.5 text-[0.75rem] font-black cursor-pointer transition-colors ${!empty && !isPM ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface-2 text-dj-text/85 hover:text-dj-text'}`}>AM</button>
            <button type="button" onClick={() => setTime(dispH, dispM, dispS, true)} title="PM (12:00–23:59)" className={`min-h-[2.75rem] px-2.5 text-[0.75rem] font-black cursor-pointer transition-colors ${!empty && isPM ? 'bg-dj-accent text-dj-on-accent' : 'bg-dj-surface-2 text-dj-text/85 hover:text-dj-text'}`}>PM</button>
          </div>
        </div>
      </div>
      {empty ? (
        <div className="mt-1 px-0.5 text-[0.6875rem] font-semibold text-dj-muted">
          {language === 'or' ? 'ଜନ୍ମ ସମୟ ବାଛନ୍ତୁ' : language === 'hi' ? 'जन्म का समय चुनें' : 'Pick the birth time'}
        </div>
      ) : (
      <div className="mt-1 flex items-center justify-between text-[0.6875rem] font-semibold text-dj-accent/85 px-0.5">
        <span>✦ {praharLabel}</span>
        <span className="font-mono text-dj-muted">
          {formatNumber(String(h24).padStart(2, '0'))}:{formatNumber(String(dispM).padStart(2, '0'))}:{formatNumber(String(dispS).padStart(2, '0'))} ({language === 'or' ? 'ଘ:ମି:ସେ' : language === 'hi' ? 'घं:मि:से' : 'H:M:S'})
        </span>
      </div>
      )}
    </div>
  );
};

/** ============ WORLD & ODISHA ADVANCED LOCATION SEARCH & CUSTOM VILLAGE BUILDER ============ */
export const MilanLocationSearch: React.FC<{ value: PlaceLocation; onChange: (l: PlaceLocation) => void; empty?: boolean }> = ({ value, onChange, empty = false }) => {
  const { language, formatNumber } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceLocation[]>([]);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const browseKey = useMemo(() => `djMilanBirthPlace_${Math.random().toString(36).slice(2, 8)}`, []);

  // Custom Village Form State (All-India 36 States & 778 Districts + PIN Auto-Fill — initialized from active location!)
  const [customName, setCustomName] = useState('');
  const [customDistrict, setCustomDistrict] = useState(() => value.district?.en || value.name.en || 'New Delhi');
  const [customStateEn, setCustomStateEn] = useState(() => value.state?.en || 'Delhi');
  const [customState, setCustomState] = useState(() => value.state?.en || 'Delhi');
  const [customLat, setCustomLat] = useState(() => String(value.latitude || 28.6139));
  const [customLon, setCustomLon] = useState(() => String(value.longitude || 77.2090));
  const [customPincode, setCustomPincode] = useState('');
  const [customLookupBusy, setCustomLookupBusy] = useState(false);
  const [customLookupStatus, setCustomLookupStatus] = useState<string | null>(null);
  const [statesList, setStatesList] = useState<GeoTrilingualLabel[]>([]);
  const [districtsList, setDistrictsList] = useState<IndiaDistrictCentroid[]>([]);

  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeqRef = useRef(0);

  // Close dropdown on outside click
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        if (!query.trim()) {
          setIsSearching(false);
        }
      }
    };
    document.addEventListener('mousedown', h);
    return () => {
      document.removeEventListener('mousedown', h);
      if (debRef.current) clearTimeout(debRef.current);
    };
  }, [query]);

  // Focus search input when activated
  useEffect(() => {
    if (isSearching && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSearching]);

  // Lazy-load All-India 36 States & UTs and State -> District centroids when modal opens
  useEffect(() => {
    if (!showCustomModal) return;
    let cancelled = false;
    getAllIndiaStatesAsync()
      .then(st => { if (!cancelled) setStatesList(st); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [showCustomModal]);

  useEffect(() => {
    if (!showCustomModal || !customStateEn) return;
    let cancelled = false;
    getDistrictsForStateAsync(customStateEn)
      .then(dists => { if (!cancelled) setDistrictsList(dists); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [showCustomModal, customStateEn]);

  // Language & Region-Aware All-India Quick Picks
  const POPULAR_QUICK_PICKS: PlaceLocation[] = useMemo(() => {
    const metroExtras: PlaceLocation[] = [
      { id: 'chennai_mp', name: { en: 'Chennai', hi: 'चेन्नई', or: 'ଚେନ୍ନାଇ' }, state: { en: 'Tamil Nadu', hi: 'तमिलनाडु', or: 'ତାମିଲନାଡୁ' }, latitude: 13.0827, longitude: 80.2707, timezone: 5.5, pincode: '600001' },
      { id: 'hyderabad_mp', name: { en: 'Hyderabad', hi: 'हैदराबाद', or: 'ହାଇଦ୍ରାବାଦ' }, state: { en: 'Telangana', hi: 'तेलंगाना', or: 'ତେଲେଙ୍ଗାନା' }, latitude: 17.3850, longitude: 78.4867, timezone: 5.5, pincode: '500001' },
      { id: 'jaipur_mp', name: { en: 'Jaipur', hi: 'जयपुर', or: 'ଜୟପୁର' }, state: { en: 'Rajasthan', hi: 'राजस्थान', or: 'ରାଜସ୍ଥାନ' }, latitude: 26.9196, longitude: 75.7878, timezone: 5.5, pincode: '302001' },
      { id: 'patna_mp', name: { en: 'Patna', hi: 'पटना', or: 'ପାଟନା' }, state: { en: 'Bihar', hi: 'बिहार', or: 'ବିହାର' }, latitude: 25.5941, longitude: 85.1356, timezone: 5.5, pincode: '800001' },
      { id: 'lucknow_mp', name: { en: 'Lucknow', hi: 'लखनऊ', or: 'ଲକ୍ଷ୍ନୌ' }, state: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' }, latitude: 26.8393, longitude: 80.9231, timezone: 5.5, pincode: '226001' },
      { id: 'ahmedabad_mp', name: { en: 'Ahmedabad', hi: 'अहमदाबाद', or: 'ଅହମ୍ମଦାବାଦ' }, state: { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' }, latitude: 23.0258, longitude: 72.5873, timezone: 5.5, pincode: '380001' },
      { id: 'pune_mp', name: { en: 'Pune', hi: 'पुणे', or: 'ପୁଣେ' }, state: { en: 'Maharashtra', hi: 'महाराष्ट्र', or: 'ମହାରାଷ୍ଟ୍ର' }, latitude: 18.5196, longitude: 73.8554, timezone: 5.5, pincode: '411001' },
    ];
    const popularIds = language === 'or'
      ? ['puri', 'bhubaneswar', 'cuttack', 'sambalpur', 'berhampur', 'delhi', 'mumbai', 'kolkata', 'bengaluru', 'varanasi']
      : ['delhi', 'mumbai', 'bengaluru', 'kolkata', 'varanasi', 'puri', 'bhubaneswar'];
    const base = popularIds
      .map(id => ODISHA_COMPREHENSIVE_LOCATIONS.find(l => l.id === id))
      .filter(Boolean) as PlaceLocation[];
    return language === 'or' ? [...base, ...metroExtras.slice(0, 4)] : [...base.slice(0, 5), ...metroExtras, ...base.slice(5)];
  }, [language]);

  const doSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }
    setResults(searchLocalLocations(trimmed));
    if (trimmed.length < 2) {
      setLoading(false);
      return;
    }
    const seq = ++searchSeqRef.current;
    setLoading(true);
    debRef.current = setTimeout(async () => {
      try {
        const pan = await searchAllIndiaLocationsAsync(trimmed, 25);
        if (seq === searchSeqRef.current) {
          setResults(pan);
        }
      } catch {
        /* retain sync curated matches */
      } finally {
        if (seq === searchSeqRef.current) {
          setLoading(false);
        }
      }
    }, 75);
  };

  const onQuery = (q: string) => {
    setQuery(q);
    setOpen(true);
    if (debRef.current) clearTimeout(debRef.current);
    if (!q.trim()) {
      searchSeqRef.current++;
      setResults([]);
      setLoading(false);
      return;
    }
    doSearch(q);
  };

  // Abroad: the nearest listed country zone (its summer time is applied on the birth date).
  const zoneFields = (lat: number, lon: number): { timezone: number; tzName?: string } => {
    if (isInIndiaBounds(lat, lon)) return { timezone: 5.5 };
    const tzName = guessBirthZone(lat, lon);
    return { timezone: zoneStandardOffsetHours(tzName), tzName };
  };

  const formatCoordHemisphere = (lat: number, lon: number): string => {
    const latH = lat < 0 ? 'S' : 'N';
    const lonH = lon < 0 ? 'W' : 'E';
    return `${formatNumber(Math.abs(lat).toFixed(2))}°${latH}, ${formatNumber(Math.abs(lon).toFixed(2))}°${lonH}`;
  };

  // High-precision live GPS with Pan-India offline nearest city/village Haversine lookup
  const useGPS = async () => {
    setGpsLoading(true);
    try {
      const res = await requestMobileGPSLocation();
      const nearestOffline = await findNearestAllIndiaLocationAsync(res.location.lat, res.location.lon);
      const distKm = Math.min(nearestOffline.distanceKm, 6371);
      const matched = nearestOffline.place;
      const inIndia = res.location.lat >= 6 && res.location.lat <= 37.5 && res.location.lon >= 68 && res.location.lon <= 97.5;

      const bestName = matched.name;
      const bestDist = matched.district || matched.name;
      const place: PlaceLocation = {
        id: res.location.id,
        name: distKm <= 250
          ? {
              en: `${bestName.en.split(' (')[0]} (${res.isExactGps ? 'Live GPS' : 'Saved'})`,
              hi: `${bestName.hi.split(' (')[0]} (${res.isExactGps ? 'लाइव GPS' : 'सहेजा गया'})`,
              or: `${bestName.or.split(' (')[0]} (${res.isExactGps ? 'GPS' : 'ସଂରକ୍ଷିତ'})`,
            }
          : {
              en: 'Live GPS Coordinates',
              hi: 'लाइव GPS निर्देशांक',
              or: 'ଲାଇଭ୍ GPS ଅବସ୍ଥାନ',
            },
        district: distKm <= 250
          ? { en: bestDist.en.split(' (')[0], hi: bestDist.hi.split(' (')[0], or: bestDist.or.split(' (')[0] }
          : { en: 'GPS Location', hi: 'GPS स्थान', or: 'GPS ଅବସ୍ଥାନ' },
        state: distKm <= 250
          ? matched.state
          : inIndia
          ? { en: 'India', hi: 'भारत', or: 'ଭାରତ' }
          : { en: 'Global', hi: 'वैश्विक', or: 'ବିଶ୍ୱ' },
        latitude: res.location.lat,
        longitude: res.location.lon,
        ...zoneFields(res.location.lat, res.location.lon),
        pincode: matched.pincode,
      };
      onChange(place);
      setIsSearching(false);
      setOpen(false);
      setQuery('');
    } catch (err) {
      console.warn('Geolocation error fallback:', err);
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          pos => {
            onChange({
              id: `gps_${Date.now()}`,
              name: { en: 'My GPS Location', hi: 'मेरा GPS स्थान', or: 'ମୋର GPS ଅବସ୍ଥାନ' },
              district: { en: 'GPS Detected', hi: 'GPS पहचाना', or: 'GPS ଚିହ୍ନଟ' },
              state: { en: 'India / Global', hi: 'भारत / वैश्विक', or: 'ଭାରତ / ବିଶ୍ୱ' },
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              ...zoneFields(pos.coords.latitude, pos.coords.longitude),
            });
            setIsSearching(false);
            setOpen(false);
            setQuery('');
          },
          () => {
            alert(
              language === 'or'
                ? 'GPS ଅବସ୍ଥାନ ମିଳିଲା ନାହିଁ। ଦୟାକରି ଲୋକେସନ ଅନ୍ କରନ୍ତୁ।'
                : language === 'hi'
                ? 'GPS स्थान उपलब्ध नहीं है। कृपया डिवाइस लोकेशन चालू करें।'
                : 'GPS location unavailable. Please enable device location.'
            );
          }
        );
      }
    } finally {
      setGpsLoading(false);
    }
  };

  // Pre-fill State & District centroid in Custom Location Modal
  const handleStatePresetChange = (newStateEn: string) => {
    setCustomStateEn(newStateEn);
    const stLabel = INDIA_STATE_I18N[newStateEn] || statesList.find(s => s.en === newStateEn);
    if (stLabel) setCustomState(stLabel[language] || stLabel.en);
    else setCustomState(newStateEn);
  };

  const handleDistrictCentroidPick = (distEn: string) => {
    const found = districtsList.find(d => d.en === distEn);
    if (!found) return;
    setCustomDistrict(found[language] || found.en);
    setCustomLat(found.lat.toFixed(4));
    setCustomLon(found.lon.toFixed(4));
  };

  // Auto-resolve exact village / pincode coordinates across All-India offline GeoNames database
  const handleAutoLocateCustom = async () => {
    const qPin = customPincode.trim();
    const qName = customName.trim();
    const qParts = qPin || qName;
    if (!qParts) return;
    setCustomLookupBusy(true);
    setCustomLookupStatus(null);
    try {
      const hits = await searchAllIndiaLocationsAsync(qParts, 10);
      const exactLocal =
        hits.find(
          l =>
            (qPin && l.pincode === qPin) ||
            (qName && l.name.en.toLowerCase() === qName.toLowerCase()) ||
            (qName && l.name.or === qName) ||
            (qName && l.name.hi === qName)
        ) || hits[0];

      if (exactLocal) {
        setCustomLat(exactLocal.latitude.toFixed(4));
        setCustomLon(exactLocal.longitude.toFixed(4));
        if (exactLocal.pincode && !qPin) setCustomPincode(exactLocal.pincode);
        if (exactLocal.district?.en) setCustomDistrict(exactLocal.district[language] || exactLocal.district.en);
        if (exactLocal.state?.en) {
          setCustomStateEn(exactLocal.state.en);
          setCustomState(exactLocal.state[language] || exactLocal.state.en);
        }
        if (!qName) setCustomName(exactLocal.name[language] || exactLocal.name.en);
        setCustomLookupStatus(
          language === 'or'
            ? `✓ ଅଫ୍‌ଲାଇନ୍ ଡାଟାବେସ୍‌ରୁ ମିଳିଲା: ${exactLocal.name.or}, ${exactLocal.state.or}`
            : language === 'hi'
            ? `✓ ऑफ़लाइन डेटाबेस से प्राप्त: ${exactLocal.name.hi}, ${exactLocal.state.hi}`
            : `✓ Matched in offline DB: ${exactLocal.name.en}, ${exactLocal.state.en} (${exactLocal.latitude.toFixed(4)}°N, ${exactLocal.longitude.toFixed(4)}°E)`
        );
      } else {
        setCustomLookupStatus(
          language === 'or'
            ? 'ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ପ୍ରିସେଟ୍ କିମ୍ବା ମାନୁଆଲ୍ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ବ୍ୟବହାର କରନ୍ତୁ।'
            : language === 'hi'
            ? 'कृपया राज्य व ज़िला प्रीसेट या मैन्युअल अक्षांश-देशांतर दर्ज करें।'
            : 'Please use State & District preset or enter exact coordinates manually.'
        );
      }
    } finally {
      setCustomLookupBusy(false);
    }
  };

  const handleSaveCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    const safeLat = Number.isFinite(lat) ? Math.max(-90, Math.min(90, lat)) : 20.2961;
    const safeLon = Number.isFinite(lon) ? Math.max(-180, Math.min(180, lon)) : 85.8245;
    const tName = transliterateName(customName.trim());
    const tDist = transliterateName(customDistrict.trim() || customStateEn || 'India');
    const stI18n = INDIA_STATE_I18N[customStateEn] || statesList.find(s => s.en === customStateEn);
    const tState = stI18n || transliterateName(customState.trim() || 'India');
    const place: PlaceLocation = {
      id: `custom_${Date.now()}`,
      name: {
        en: tName.en || customName.trim(),
        hi: tName.hi || customName.trim(),
        or: tName.or || customName.trim(),
      },
      district: {
        en: tDist.en || customDistrict.trim() || 'India',
        hi: tDist.hi || customDistrict.trim() || 'भारत',
        or: tDist.or || customDistrict.trim() || 'ଭାରତ',
      },
      state: {
        en: tState.en || customState.trim() || 'India',
        hi: tState.hi || customState.trim() || 'भारत',
        or: tState.or || customState.trim() || 'ଭାରତ',
      },
      latitude: safeLat,
      longitude: safeLon,
      ...zoneFields(safeLat, safeLon),
      pincode: customPincode.trim() || undefined,
    };
    saveCustomLocation(place);
    onChange(place);
    setShowCustomModal(false);
    setIsSearching(false);
    setOpen(false);
    setQuery('');
    setCustomLookupStatus(null);
  };

  const t = {
    ph: language === 'or' ? 'ସମଗ୍ର ଭାରତ: ଗାଁ, ସହର, ଜିଲ୍ଲା ବା ପିନ୍‌କୋଡ୍ ଖୋଜନ୍ତୁ...' : language === 'hi' ? 'संपूर्ण भारत: गाँव, शहर, ज़िला या पिनकोड खोजें...' : 'Search All India: village, city, district or PIN...',
    gps: language === 'or' ? 'ମୋର GPS ଅବସ୍ଥାନ ନିଅନ୍ତୁ' : language === 'hi' ? 'मेरा GPS स्थान लें' : 'Use live GPS',
    addCustom: language === 'or' ? '➕ ନିଜ ଗାଁ / କଷ୍ଟମ୍ ସ୍ଥାନ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? '➕ अपना गाँव / कस्टम स्थान जोड़ें' : '➕ Add Custom Village / Coordinates',
    popular: language === 'or' ? 'ଲୋକପ୍ରିୟ ସ୍ଥାନସମୂହ (୧-କ୍ଲିକ୍ ଚୟନ):' : language === 'hi' ? 'लोकप्रिय स्थान (1-क्लिक चयन):' : 'Popular Places (1-Click Select):',
    change: language === 'or' ? 'ବଦଳାନ୍ତୁ' : language === 'hi' ? 'बदलें' : 'Change',
    selected: language === 'or' ? 'ଚୟନିତ' : language === 'hi' ? 'चयनित' : 'Selected',
    none: language === 'or' ? 'କୌଣସି ଫଳାଫଳ ମିଳିଲା ନାହିଁ। ନିମ୍ନରୁ କଷ୍ଟମ୍ ଗାଁ ଯୋଡ଼ନ୍ତୁ।' : language === 'hi' ? 'कोई परिणाम नहीं मिला। नीचे से कस्टम गाँव जोड़ें।' : 'No results found. Add custom village below.',
  };

  return (
    <div className="relative" ref={ref}>
      {/* ============ 0. NOTHING PICKED YET (new user: no made-up city) ============ */}
      {empty && !isSearching ? (
        <button
          type="button"
          data-testid="milan-place-empty"
          onClick={() => { setIsSearching(true); setOpen(true); }}
          className="flex min-h-[2.75rem] w-full items-center gap-2.5 rounded-xl border border-dashed border-dj-accent/50 bg-dj-surface-2 p-2.5 text-left"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dj-accent/30 bg-dj-accent/15 text-dj-accent">
            <MapPin className="h-4 w-4" />
          </span>
          <span className="text-[0.8125rem] font-bold text-dj-muted">
            {language === 'or' ? 'ଜନ୍ମ ସ୍ଥାନ ବାଛନ୍ତୁ' : language === 'hi' ? 'जन्म स्थान चुनें' : 'Pick the birth place'}
          </span>
        </button>
      ) : !isSearching ? (
        <div className="flex flex-wrap items-center justify-end gap-2 p-2.5 rounded-xl bg-dj-surface-2 border border-dj-line hover:border-dj-accent/50 transition-all shadow-inner group">
          <button
            type="button"
            onClick={() => { setIsSearching(true); setOpen(true); }}
            className="flex items-center gap-2.5 min-w-[min(100%,13rem)] text-left flex-1 cursor-pointer"
            title={language === 'or' ? 'ସ୍ଥାନ ବଦଳାଇବା ପାଇଁ କ୍ଲିକ୍ କରନ୍ତୁ' : language === 'hi' ? 'स्थान बदलने के लिए क्लिक करें' : 'Click to change location'}
          >
            <div className="w-8 h-8 rounded-lg bg-dj-accent/15 border border-dj-accent/30 flex items-center justify-center shrink-0 text-dj-accent group-hover:scale-105 transition-transform">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-dj-text truncate">
                  {value.name[language as 'or'] || value.name.en}
                </span>
                <span className="text-[0.6875rem] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-dj-good font-bold shrink-0">
                  {t.selected}
                </span>
              </div>
              <div className="text-[0.6875rem] text-dj-muted flex flex-wrap items-center gap-x-1.5 mt-0.5">
                <span>{[value.district?.[language as 'or'] || value.district?.en, value.state?.[language as 'or'] || value.state?.en].filter(Boolean).join(', ')}</span>
                <span>•</span>
                <span className="font-mono text-dj-accent">{formatCoordHemisphere(value.latitude, value.longitude)}</span>
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => { setIsSearching(true); setOpen(true); }}
              className="px-2.5 py-1.5 rounded-lg bg-dj-surface-2 hover:bg-dj-line/40 border border-dj-line text-dj-text hover:text-dj-text text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              title={t.change}
            >
              <Edit3 className="w-3 h-3 text-dj-accent" />
              <span>{t.change}</span>
            </button>

            <button
              type="button"
              onClick={useGPS}
              title={t.gps}
              className="p-1.5 rounded-lg bg-dj-accent/15 hover:bg-dj-accent/25 border border-dj-accent/40 text-dj-accent transition-colors cursor-pointer"
            >
              {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setCustomName(value.name[language as 'or'] || value.name.en || '');
                setCustomDistrict(value.district?.[language as 'or'] || value.district?.en || value.name.en || 'New Delhi');
                setCustomStateEn(value.state?.en || 'Delhi');
                setCustomState(value.state?.[language as 'or'] || value.state?.en || 'Delhi');
                setCustomPincode(value.pincode || '');
                setCustomLookupStatus(null);
                setCustomLat(value.latitude.toString());
                setCustomLon(value.longitude.toString());
                setShowCustomModal(true);
              }}
              title={t.addCustom}
              className="p-1.5 rounded-lg bg-dj-surface-2 hover:bg-dj-accent/20 border border-dj-line hover:border-dj-accent/40 text-dj-accent transition-colors cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* ============ 2. ACTIVE SEARCH INPUT BAR ============ */
        <div className="space-y-1.5">
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-dj-accent" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                autoComplete="off"
                onChange={e => onQuery(e.target.value)}
                onFocus={() => setOpen(true)}
                placeholder={t.ph}
                className="w-full bg-dj-surface-2 border border-dj-accent/60 focus:border-dj-accent rounded-xl pl-9 pr-8 py-2.5 text-xs text-dj-text font-bold focus:outline-none shadow-lg shadow-amber-500/5"
              />
              {loading && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-dj-accent animate-spin" />}
              {!loading && (
                <button
                  type="button"
                  onClick={() => {
                    if (query) {
                      setQuery('');
                      setResults([]);
                    } else {
                      setIsSearching(false);
                      setOpen(false);
                    }
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-dj-muted hover:text-dj-text"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={useGPS}
              title={t.gps}
              className="px-3 rounded-xl bg-dj-accent/15 border border-dj-accent/40 text-dj-accent hover:bg-dj-accent/25 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
            >
              {gpsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              <span className="hidden sm:inline">GPS</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCustomName(query);
                setShowCustomModal(true);
              }}
              title={t.addCustom}
              className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-400/20 hover:from-amber-500/30 hover:to-yellow-400/30 border border-dj-accent/40 text-dj-accent text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5 text-dj-accent" />
              <span className="hidden sm:inline">{language === 'or' ? 'କଷ୍ଟମ୍' : language === 'hi' ? 'कस्टम' : 'Custom'}</span>
            </button>
          </div>
          <button
            type="button"
            data-testid="milan-browse-villages"
            onClick={() => setBrowseOpen(true)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-dj-surface-2 hover:bg-dj-line/40 border border-dj-line text-dj-text text-[0.75rem] font-bold flex items-center gap-2 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-dj-accent shrink-0" />
            <span className="flex-1 text-left">
              {language === 'or' ? 'ଜିଲ୍ଲାରୁ ଜନ୍ମ ଗାଁ / ପିନ୍‌କୋଡ୍ ବାଛନ୍ତୁ' : language === 'hi' ? 'ज़िले से जन्म का गाँव / पिनकोड चुनें' : 'Pick birth village / PIN from the district'}
            </span>
            <ChevronRight className="w-4 h-4 text-dj-muted shrink-0" />
          </button>
        </div>
      )}

      <DistrictBrowseSheet
        open={browseOpen}
        onClose={() => setBrowseOpen(false)}
        language={language}
        startStateEn={value.state?.en}
        onChoose={(place) => {
          onChange(place);
          setIsSearching(false);
          setOpen(false);
          setQuery('');
        }}
        backKey={browseKey}
      />

      {/* ============ 3. RICH DROPDOWN (Unclipped z-[95], Quick Picks + Instant 180+ Local + Worldwide + Custom) ============ */}
      {open && isSearching && (
        <div className="absolute left-0 right-0 z-[95] mt-1.5 w-full bg-[#090d1e] border-2 border-dj-accent/55 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden">
          {/* Quick Popular Picks Chips (when query is empty) */}
          {!query.trim() && (
            <div className="p-3 border-b border-dj-line bg-dj-surface-2">
              <div className="text-[0.6875rem] font-bold text-dj-accent uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>{t.popular}</span>
                <span className="text-dj-muted text-[0.6875rem] font-normal">
                  {language === 'or' ? 'ସମଗ୍ର ଭାରତ • ୧୯,୨୦୦+ ପିନ୍' : language === 'hi' ? 'संपूर्ण भारत • 19,200+ पिन' : 'All India • 19,200+ PINs Offline'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_QUICK_PICKS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onChange(p);
                      setIsSearching(false);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`px-2 py-1 rounded-lg text-[0.6875rem] font-bold border transition-all cursor-pointer ${
                      value.id === p.id
                        ? 'bg-dj-accent text-dj-on-accent border-dj-accent shadow-sm'
                        : 'bg-dj-surface-2 hover:bg-dj-line/40 text-dj-text/85 hover:text-dj-text border-dj-line hover:border-dj-accent/40'
                    }`}
                  >
                    {p.name[language as 'or'] || p.name.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search Results List */}
          <div className="max-h-56 overflow-y-auto custom-scrollbar p-1.5">
            {/* Live GPS Option */}
            <button
              type="button"
              onClick={useGPS}
              className="w-full text-left px-3 py-2 rounded-xl bg-dj-surface-2 hover:bg-emerald-900/40 border border-emerald-500/25 transition-colors flex items-center justify-between mb-1 cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-dj-good group-hover:scale-110 transition-transform" />
                <div>
                  <span className="block text-xs font-black text-dj-good">{t.gps}</span>
                  <span className="block text-[0.6875rem] text-dj-good/80">
                    {language === 'or'
                      ? 'ମୋବାଇଲ୍ ସେନ୍ସର୍ରୁ ସଠିକ୍ ଅକ୍ଷାଂଶ ଓ ଦ୍ରାଘିମା ନିଅନ୍ତୁ'
                      : language === 'hi'
                      ? 'डिवाइस GPS से सटीक अक्षांश और देशांतर प्राप्त करें'
                      : 'Detect accurate coordinates directly from device GPS'}
                  </span>
                </div>
              </div>
              <span className="text-[0.6875rem] px-2 py-0.5 rounded bg-emerald-500/20 text-dj-good font-bold shrink-0">
                {language === 'or' ? 'ଲାଇଭ୍' : language === 'hi' ? 'लाइव' : 'Live'}
              </span>
            </button>

            {/* Results items */}
            {results.length > 0 && results.map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onChange(r);
                  setIsSearching(false);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-start gap-2.5 my-0.5 cursor-pointer ${
                  value.id === r.id
                    ? 'bg-dj-accent/20 border border-dj-accent/50 text-white'
                    : 'hover:bg-dj-accent/15 text-dj-text border border-transparent'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-dj-accent shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-dj-text truncate">
                      {r.name[language as 'or'] || r.name.en}
                    </span>
                    <span className="text-[0.6875rem] text-dj-accent font-mono shrink-0">
                      {formatCoordHemisphere(r.latitude, r.longitude)}
                    </span>
                  </div>
                  <div className="text-[0.6875rem] text-dj-muted truncate mt-0.5">
                    {[r.district?.[language as 'or'] || r.district?.en, r.state?.[language as 'or'] || r.state?.en].filter(Boolean).join(', ')}
                    {r.pincode ? ` • PIN: ${formatNumber(r.pincode)}` : ''}
                  </div>
                </div>
              </button>
            ))}

            {/* No search results feedback */}
            {query.trim().length >= 2 && results.length === 0 && !loading && (
              <div className="p-3 text-center text-xs text-dj-muted space-y-1">
                <p>{t.none}</p>
              </div>
            )}
          </div>

          {/* Bottom Sticky Action: Add Custom Village */}
          <div className="p-2 border-t border-dj-line bg-dj-surface-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setCustomName(query.trim());
                setShowCustomModal(true);
              }}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-cosmic-gold/20 to-yellow-400/20 hover:from-amber-500/30 hover:to-yellow-400/30 border border-dj-accent/40 text-dj-accent text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
            >
              <PlusCircle className="w-4 h-4 text-dj-accent" />
              <span>{query.trim() ? `➕ "${query.trim()}" ${language === 'or' ? 'ସ୍ଥାନକୁ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'को कस्टम स्थान जोड़ें' : 'Add Custom Place'}` : t.addCustom}</span>
            </button>
          </div>
        </div>
      )}

      {/* ============ 4. CUSTOM LOCATION / VILLAGE BUILDER MODAL ============ */}
      {showCustomModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={(e) => { if (e.target === e.currentTarget) setShowCustomModal(false); }}
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-gradient-to-b from-cosmic-900 to-cosmic-950 border-2 border-dj-accent/50 rounded-3xl p-5 sm:p-6 shadow-2xl relative text-dj-text space-y-4">
            <button
              type="button"
              onClick={() => setShowCustomModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-dj-muted hover:text-dj-text hover:bg-dj-line/40 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 text-dj-accent text-xs font-bold uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                <span>{language === 'or' ? 'ଉନ୍ନତ ସ୍ଥାନ ଯୋଗ' : language === 'hi' ? 'उन्नत स्थान निर्माता' : 'Advanced Location Builder'}</span>
              </div>
              <h3 className="text-base sm:text-lg font-black font-serif text-dj-text">
                {language === 'or' ? 'ସମଗ୍ର ଭାରତ: କଷ୍ଟମ୍ ଗାଁ / ସ୍ଥାନ ଯୋଡ଼ନ୍ତୁ' : language === 'hi' ? 'संपूर्ण भारत: अपना गाँव / स्थान जोड़ें' : 'All India: Add Custom Village / Location'}
              </h3>
              <p className="text-xs text-dj-muted mt-0.5">
                {language === 'or' ? 'ସଠିକ୍ ଗ୍ରାମ ନାମ ଓ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ସହ ଜନ୍ମ କୁଣ୍ଡଳୀ ଓ ମେଳକ ତିଆରି କରନ୍ତୁ।' : language === 'hi' ? 'सटीक गाँव के नाम और अक्षांश-देशांतर के साथ लग्न और कुंडली मिलान गणना करें।' : 'Enter accurate village name and coordinates for precise Lagna & Milan calculation.'}
              </p>
            </div>

            <form onSubmit={handleSaveCustom} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-dj-text/85 block mb-1">
                  {language === 'or' ? 'ଗାଁ / ସ୍ଥାନର ନାମ *' : language === 'hi' ? 'गाँव / स्थान का नाम *' : 'Village / Place Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={e => setCustomName(e.target.value)}
                  placeholder={language === 'or' ? 'ଯଥା: କଳାରାବାଙ୍କ, ବାରଣାସୀ, ପୁଣେ...' : language === 'hi' ? 'जैसे: पुरी, वाराणसी, पुणे, पटना...' : 'e.g. Kalarabank, Varanasi, Pune, Patna...'}
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3.5 py-2.5 text-xs text-dj-text font-bold focus:outline-none"
                />
              </div>

              {/* All-India State (36 States/UTs) & District Centroid (658 Districts) Preset Dropdowns */}
              {statesList.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                      {language === 'or' ? 'ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ (୩୬)' : language === 'hi' ? 'राज्य / केंद्रशासित प्रदेश (36)' : 'All-India State / UT (36)'}
                    </label>
                    <select
                      value={customStateEn}
                      onChange={e => handleStatePresetChange(e.target.value)}
                      className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-2.5 py-2 text-xs text-dj-text font-bold focus:outline-none cursor-pointer"
                    >
                      {statesList.map(st => (
                        <option key={st.en} value={st.en} className="bg-dj-surface-2 text-dj-text">
                          {st[language]} ({st.en})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                      {language === 'or' ? 'ଜିଲ୍ଲା ପ୍ରିସେଟ୍ (କୋଅର୍ଡିନେଟ୍ସ)' : language === 'hi' ? 'ज़िला निर्देशांक प्रीसेट' : 'District Centroid Preset'}
                    </label>
                    <select
                      value=""
                      onChange={e => handleDistrictCentroidPick(e.target.value)}
                      className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-2.5 py-2 text-xs text-dj-text font-bold focus:outline-none cursor-pointer"
                    >
                      <option value="" className="bg-dj-surface-2 text-dj-muted">
                        {language === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ...' : language === 'hi' ? 'ज़िला चुनें...' : 'Pick district centroid...'}
                      </option>
                      {districtsList.map(d => (
                        <option key={d.en} value={d.en} className="bg-dj-surface-2 text-dj-text">
                          {d[language]} ({d.en}) • {formatCoordHemisphere(d.lat, d.lon)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                  {language === 'or' ? 'ଜିଲ୍ଲା ନାମ' : language === 'hi' ? 'ज़िला' : 'District / Region'}
                </label>
                <input
                  type="text"
                  value={customDistrict}
                  onChange={e => setCustomDistrict(e.target.value)}
                  className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-bold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                    {language === 'or' ? 'ଅକ୍ଷାଂଶ (Latitude °N/S)' : language === 'hi' ? 'अक्षांश (Latitude °N/S)' : 'Latitude (°N/S)'}
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="-90"
                    max="90"
                    required
                    value={customLat}
                    onChange={e => setCustomLat(e.target.value)}
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono font-bold focus:outline-none text-center"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                    {language === 'or' ? 'ଦ୍ରାଘିମା (Longitude °E/W)' : language === 'hi' ? 'देशांतर (Longitude °E/W)' : 'Longitude (°E/W)'}
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="-180"
                    max="180"
                    required
                    value={customLon}
                    onChange={e => setCustomLon(e.target.value)}
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono font-bold focus:outline-none text-center"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                    {language === 'or' ? 'ରାଜ୍ୟ / ଦେଶ' : language === 'hi' ? 'राज्य / देश' : 'State / Country'}
                  </label>
                  <input
                    type="text"
                    value={customState}
                    onChange={e => setCustomState(e.target.value)}
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-bold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-dj-text/85 block mb-1">
                    {language === 'or' ? 'ପିନ୍‌କୋଡ୍ (Pincode - ଇଚ୍ଛାଧୀନ)' : language === 'hi' ? 'पिनकोड (वैकल्पिक)' : 'Pincode (Optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={customPincode}
                    onChange={e => setCustomPincode(e.target.value)}
                    placeholder="751001"
                    className="w-full bg-dj-surface-2 border border-dj-line focus:border-dj-accent rounded-xl px-3 py-2 text-xs text-dj-text font-mono font-bold focus:outline-none text-center"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleAutoLocateCustom}
                  disabled={customLookupBusy || (!customName.trim() && !customPincode.trim())}
                  className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-dj-info text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {customLookupBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Compass className="w-3.5 h-3.5 text-dj-info" />}
                  <span>
                    {language === 'or'
                      ? 'ଗାଁ / ପିନ୍‌କୋଡ୍‌ରୁ ସଠିକ୍ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ଖୋଜନ୍ତୁ'
                      : language === 'hi'
                      ? 'गाँव / पिनकोड से सटीक अक्षांश-देशांतर खोजें'
                      : 'Auto-Fetch Exact Village / Pincode Coordinates'}
                  </span>
                </button>
                {customLookupStatus && (
                  <p className="text-[11px] font-semibold text-dj-good text-center">{customLookupStatus}</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dj-surface-2 hover:bg-dj-line/40 border border-dj-line text-xs font-bold text-dj-text/85 transition-colors"
                >
                  {language === 'or' ? 'ବାତିଲ' : language === 'hi' ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-cosmic-gold to-yellow-400 text-cosmic-950 text-xs font-black shadow-lg hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
                >
                  {language === 'or' ? '✓ ସେଭ୍ ଓ ଚୟନ କରନ୍ତୁ' : language === 'hi' ? '✓ सेव और चयन करें' : '✓ Save & Select'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
