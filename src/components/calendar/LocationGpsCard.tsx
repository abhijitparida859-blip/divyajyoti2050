import React, { useEffect, useState } from 'react';
import { LocateFixed, MapPin, RotateCcw, Check, X, Settings2 } from 'lucide-react';
import { canOpenPhoneSettings, openPhoneSettings } from '../../core/geo/locationAccess';
import {
  GPS_FAIL_TEXT,
  buildGpsCityLocation,
  gpsFailHelp,
  gradeAccuracy,
  sunriseShiftSeconds,
  type GpsFailReason,
  type LocateSuccess,
} from '../../core/geo/deviceLocation';

type Lang = 'or' | 'hi' | 'en';

export type GpsCardState =
  | { phase: 'idle' }
  | { phase: 'locating' }
  | { phase: 'found'; result: LocateSuccess }
  | { phase: 'failed'; reason: GpsFailReason };

interface LocationGpsCardProps {
  language: Lang;
  state: GpsCardState;
  onStart: () => void;
  onCancel: () => void;
  onConfirm: (result: LocateSuccess) => void;
  /** Android gave only "approximate" location (precise switched off for this app). */
  coarseOnly?: boolean;
}

const ODIA_DIGITS = '୦୧୨୩୪୫୬୭୮୯';
const HINDI_DIGITS = '०१२३४५६७८९';

/** Digits in the reader's script (Odia / Devanagari / Latin). */
export function localDigits(value: string | number, lang: Lang): string {
  const s = String(value);
  if (lang === 'or') return s.replace(/[0-9]/g, (d) => ODIA_DIGITS[Number(d)]);
  if (lang === 'hi') return s.replace(/[0-9]/g, (d) => HINDI_DIGITS[Number(d)]);
  return s;
}

/** "±25 m" / "±1.2 km" in the reader's language. */
export function formatAccuracy(accuracyM: number, lang: Lang): string {
  const m = lang === 'or' ? 'ମି.' : lang === 'hi' ? 'मी.' : 'm';
  const km = lang === 'or' ? 'କି.ମି.' : lang === 'hi' ? 'कि.मी.' : 'km';
  if (accuracyM >= 1000) return `±${localDigits((accuracyM / 1000).toFixed(1), lang)} ${km}`;
  return `±${localDigits(Math.max(1, Math.round(accuracyM)), lang)} ${m}`;
}

export function formatDistanceKm(distanceKm: number, lang: Lang): string {
  const km = lang === 'or' ? 'କି.ମି.' : lang === 'hi' ? 'कि.मी.' : 'km';
  const v = distanceKm < 10 ? distanceKm.toFixed(1) : String(Math.round(distanceKm));
  return `${localDigits(v, lang)} ${km}`;
}

function coordText(lat: number, lon: number, lang: Lang): string {
  const ns = lang === 'or' ? (lat >= 0 ? 'ଉ' : 'ଦ') : lang === 'hi' ? (lat >= 0 ? 'उ.' : 'द.') : lat >= 0 ? 'N' : 'S';
  const ew = lang === 'or' ? (lon >= 0 ? 'ପୂ' : 'ପ') : lang === 'hi' ? (lon >= 0 ? 'पू.' : 'प.') : lon >= 0 ? 'E' : 'W';
  return `${localDigits(Math.abs(lat).toFixed(4), lang)}°${ns}, ${localDigits(Math.abs(lon).toFixed(4), lang)}°${ew}`;
}

/** The "Use my location" card at the top of the place picker. */
export const LocationGpsCard: React.FC<LocationGpsCardProps> = ({ language, state, onStart, onCancel, onConfirm, coarseOnly = false }) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  // Name picked from "nearby villages" (-1 = the nearest office). The GPS point never changes.
  const [pickedNear, setPickedNear] = useState(-1);
  const foundKey = state.phase === 'found' ? `${state.result.fix.lat},${state.result.fix.lon}` : '';
  useEffect(() => setPickedNear(-1), [foundKey]);

  if (state.phase === 'idle') {
    return (
      <button
        type="button"
        data-testid="location-gps-btn"
        onClick={onStart}
        className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-dj-accent text-dj-on-accent text-left min-h-[4rem] shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
      >
        <span className="shrink-0 w-11 h-11 rounded-full bg-dj-on-accent/15 flex items-center justify-center">
          <LocateFixed className="w-6 h-6" />
        </span>
        <span className="min-w-0">
          <span className="block text-base font-semibold leading-snug">
            {L('ମୋର ଏବେର ସ୍ଥାନ ବ୍ୟବହାର କରନ୍ତୁ', 'मेरी अभी की जगह इस्तेमाल करें', 'Use my current location')}
          </span>
          <span className="block text-[0.8125rem] opacity-90 leading-snug">
            {L('ଫୋନ୍‌ର GPS ରୁ • ବିନା ଇଣ୍ଟରନେଟ୍‌ରେ ମଧ୍ୟ ଚାଲେ', 'फ़ोन के GPS से • बिना इंटरनेट भी चलता है', "From your phone's GPS • works without internet too")}
          </span>
        </span>
      </button>
    );
  }

  if (state.phase === 'locating') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="location-gps-locating"
        className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-dj-surface border border-dj-accent/40"
      >
        <span className="relative shrink-0 w-11 h-11 rounded-full bg-dj-accent/15 flex items-center justify-center text-dj-accent">
          <span className="absolute inset-0 rounded-full border-2 border-dj-accent/50 animate-ping" aria-hidden />
          <LocateFixed className="w-6 h-6" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base font-semibold leading-snug">
            {L('ଆପଣଙ୍କ ସ୍ଥାନ ଖୋଜୁଛି…', 'आपकी जगह ढूँढ रहे हैं…', 'Finding where you are…')}
          </span>
          <span className="block text-[0.8125rem] text-dj-muted leading-snug">
            {L('ଖୋଲା ଜାଗା କିମ୍ବା ଝରକା ପାଖରେ ଶୀଘ୍ର ମିଳେ', 'खुली जगह या खिड़की के पास जल्दी मिलता है', 'Quicker near a window or outdoors')}
          </span>
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="shrink-0 min-h-[2.75rem] px-3 rounded-xl border border-dj-line text-sm font-semibold text-dj-muted hover:bg-dj-surface-2 cursor-pointer"
        >
          {L('ବନ୍ଦ', 'रोकें', 'Stop')}
        </button>
      </div>
    );
  }

  if (state.phase === 'failed') {
    const text = GPS_FAIL_TEXT[state.reason];
    // In the Android app one tap opens the right phone page: this app's permissions when
    // location was refused, the Location switch when it is off or finds no signal.
    const settingsKind: 'app' | 'location' | null =
      state.reason === 'denied' ? 'app' : state.reason === 'unavailable' || state.reason === 'timeout' ? 'location' : null;
    const showSettings = settingsKind != null && canOpenPhoneSettings(settingsKind);
    return (
      <div role="alert" data-testid="location-gps-error" className="w-full p-3.5 rounded-2xl border border-dj-bad/50 bg-dj-bad/10 space-y-2">
        <p className="flex items-center gap-2 text-base font-semibold text-dj-bad">
          <X className="w-5 h-5 shrink-0" />
          <span>{text.title[language]}</span>
        </p>
        <p className="text-sm leading-relaxed">{gpsFailHelp(state.reason)[language]}</p>
        <div className="flex flex-wrap gap-2">
        {showSettings && settingsKind && (
          <button
            type="button"
            data-testid="location-gps-settings-btn"
            onClick={() => openPhoneSettings(settingsKind)}
            className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <Settings2 className="w-4 h-4" />
            {settingsKind === 'app'
              ? L('ଅନୁମତି ଖୋଲନ୍ତୁ', 'अनुमति खोलें', 'Open permissions')
              : L('ଲୋକେସନ୍ ଚାଲୁ କରନ୍ତୁ', 'लोकेशन चालू करें', 'Turn on Location')}
          </button>
        )}
        <button
          type="button"
          onClick={onStart}
          className="min-h-[2.75rem] px-4 rounded-xl bg-dj-surface border border-dj-line text-sm font-semibold flex items-center gap-2 cursor-pointer active:scale-95"
        >
          <RotateCcw className="w-4 h-4" />
          {L('ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ', 'फिर से कोशिश करें', 'Try again')}
        </button>
        </div>
      </div>
    );
  }

  const found = state.result;
  const nearby = found.nearby || [];
  const chosen = pickedNear >= 0 && nearby[pickedNear] ? nearby[pickedNear] : null;
  const result: LocateSuccess = chosen
    ? { ...found, place: chosen.place, distanceKm: chosen.distanceKm, location: buildGpsCityLocation(found.fix, chosen.place) }
    : found;
  const { place, fix, distanceKm } = result;
  const town = found.town?.[language];
  const name = place.name[language].split(' (')[0];
  const district = place.district?.[language]?.split(' (')[0];
  const areaLine = Array.from(
    new Set([town && town !== name ? town : undefined, district, place.state[language]].filter((v): v is string => Boolean(v)))
  ).join(', ');
  const grade = gradeAccuracy(fix.accuracyM);
  const shift = sunriseShiftSeconds(fix.accuracyM, fix.lat);
  const gradeTone = grade === 'exact' ? 'text-dj-good border-dj-good/40' : grade === 'good' ? 'text-dj-info border-dj-info/40' : 'text-dj-bad border-dj-bad/40';

  return (
    <div data-testid="location-gps-found" className="w-full p-3.5 rounded-2xl bg-dj-surface border border-dj-good/50 space-y-3">
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-11 h-11 rounded-full bg-dj-good/15 text-dj-good flex items-center justify-center">
          <MapPin className="w-6 h-6" />
        </span>
        <div className="min-w-0">
          <p className="text-[0.75rem] font-semibold text-dj-muted">{L('ଆପଣ ଏଠାରେ ଅଛନ୍ତି', 'आप यहाँ हैं', 'You are here')}</p>
          <p className="text-lg font-semibold leading-snug break-words">{name}</p>
          <p className="text-sm text-dj-muted leading-snug">
            {areaLine}
            {place.pincode ? ` • ${L('ପିନ୍', 'पिन', 'PIN')} ${localDigits(place.pincode, language)}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[0.75rem] font-semibold">
        {fix.accuracyM != null && (
          <span data-testid="location-gps-accuracy" className={`px-2.5 py-1 rounded-full border ${gradeTone}`}>
            {L('ସଠିକତା', 'सटीकता', 'Accuracy')} {formatAccuracy(fix.accuracyM, language)}
          </span>
        )}
        <span className="px-2.5 py-1 rounded-full border border-dj-line text-dj-muted">
          {distanceKm < 1
            ? L('ଏହି ସ୍ଥାନ ପାଖରେ', 'इसी जगह के पास', 'Right at this place')
            : L(
                `${name} ରୁ ${formatDistanceKm(distanceKm, language)}`,
                `${name} से ${formatDistanceKm(distanceKm, language)}`,
                `${formatDistanceKm(distanceKm, language)} from ${name}`
              )}
        </span>
        <span className="px-2.5 py-1 rounded-full border border-dj-line text-dj-muted font-mono">{coordText(fix.lat, fix.lon, language)}</span>
      </div>

      <p className="text-[0.8125rem] text-dj-muted leading-relaxed">
        {L('ପଞ୍ଚାଙ୍ଗ ଆପଣଙ୍କ ଠିକ୍ GPS ବିନ୍ଦୁରୁ ଗଣନା ହେବ', 'पंचांग आपके सही GPS बिंदु से बनेगा', 'The Panchang will use your exact GPS point')}
        {shift != null &&
          (shift < 1
            ? L(' — ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ୧ ସେକେଣ୍ଡରୁ କମ୍ ଫରକ।', ' — सूर्योदय के समय में १ सेकंड से भी कम फ़र्क।', ' — under 1 second off on sunrise.')
            : L(
                ` — ସୂର୍ଯ୍ୟୋଦୟ ସମୟରେ ପ୍ରାୟ ${localDigits(Math.round(shift), 'or')} ସେକେଣ୍ଡ ଫରକ।`,
                ` — सूर्योदय के समय में लगभग ${localDigits(Math.round(shift), 'hi')} सेकंड का फ़र्क।`,
                ` — about ${Math.round(shift)} s off on sunrise.`
              ))}
        {shift == null && (language === 'en' ? '.' : '।')}
      </p>

      {grade === 'rough' && (
        <p className="text-[0.8125rem] text-dj-bad leading-relaxed">
          {L(
            'ସ୍ଥାନ ଅନୁମାନିକ — ଖୋଲା ଜାଗାରେ "ପୁଣି ଖୋଜନ୍ତୁ" ଦବାନ୍ତୁ, କିମ୍ବା ତଳୁ ସହର ବାଛନ୍ତୁ।',
            'जगह अनुमानित है — खुली जगह में "फिर से ढूँढें" दबाएँ, या नीचे से शहर चुनें।',
            'This position is approximate — tap "Find again" outdoors, or pick your city below.'
          )}
        </p>
      )}

      {found.outsideIndia && (
        <p data-testid="location-gps-abroad" className="text-[0.8125rem] leading-relaxed rounded-xl border border-dj-info/50 bg-dj-info/10 p-2.5">
          {L(
            'ଆପଣ ଭାରତ ବାହାରେ ଅଛନ୍ତି। ସୂର୍ଯ୍ୟୋଦୟ ଓ ତିଥି ଏହି ସ୍ଥାନରୁ ଗଣନା ହେବ, କିନ୍ତୁ ଘଡ଼ି ସମୟ ଭାରତୀୟ ସମୟ (IST) ରେ ଦେଖାଯିବ।',
            'आप भारत से बाहर हैं। सूर्योदय और तिथि इसी जगह से बनेंगे, पर घड़ी का समय भारतीय समय (IST) में दिखेगा।',
            'You are outside India. Sunrise and tithi are worked out for this place, but clock times are shown in Indian time (IST).'
          )}
        </p>
      )}

      {coarseOnly && (
        <div data-testid="location-gps-coarse" className="rounded-xl border border-dj-bad/40 bg-dj-bad/10 p-2.5 space-y-2">
          <p className="text-[0.8125rem] leading-relaxed">
            {L(
              'ଫୋନ୍ କେବଳ "ଅନୁମାନିକ" ସ୍ଥାନ ଦେଉଛି। Permissions → Location ରେ "Use precise location" ଚାଲୁ କରନ୍ତୁ, ତାପରେ "ପୁଣି ଖୋଜନ୍ତୁ" ଦବାନ୍ତୁ।',
              'फ़ोन सिर्फ़ "अनुमानित" जगह दे रहा है। Permissions → Location में "Use precise location" चालू करें, फिर "फिर से ढूँढें" दबाएँ।',
              'The phone is giving only an "approximate" location. In Permissions → Location turn on "Use precise location", then tap "Find again".'
            )}
          </p>
          {canOpenPhoneSettings('app') && (
            <button
              type="button"
              data-testid="location-gps-precise-btn"
              onClick={() => openPhoneSettings('app')}
              className="min-h-[2.75rem] px-4 rounded-xl bg-dj-accent text-dj-on-accent text-sm font-semibold flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Settings2 className="w-4 h-4" />
              {L('ଅନୁମତି ଖୋଲନ୍ତୁ', 'अनुमति खोलें', 'Open permissions')}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          data-testid="location-gps-confirm"
          onClick={() => onConfirm(result)}
          className="min-h-[3rem] px-3 rounded-xl bg-dj-accent text-dj-on-accent text-base font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
        >
          <Check className="w-5 h-5" />
          {L('ହଁ, ଏହି ସ୍ଥାନ ରଖନ୍ତୁ', 'हाँ, यही जगह रखें', 'Yes, use this place')}
        </button>
        <button
          type="button"
          onClick={onStart}
          className="min-h-[3rem] px-3 rounded-xl border border-dj-line text-sm font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95"
        >
          <RotateCcw className="w-4 h-4" />
          {L('ପୁଣି ଖୋଜନ୍ତୁ', 'फिर से ढूँढें', 'Find again')}
        </button>
      </div>

      {nearby.length > 0 && (
        <div data-testid="location-gps-nearby" className="space-y-1.5 pt-1">
          <p className="text-[0.8125rem] font-semibold">
            {L('ପାଖ ଗାଁ — ଅନ୍ୟ ନାମ ଥିଲେ ବାଛନ୍ତୁ', 'पास के गाँव — नाम अलग हो तो चुनें', 'Nearby villages — pick if the name is different')}
          </p>
          {[{ place: found.place, distanceKm: found.distanceKm }, ...nearby].map((n, i) => {
            const active = i - 1 === pickedNear;
            return (
              <button
                key={n.place.id}
                type="button"
                data-testid={`location-gps-nearby-${i}`}
                aria-pressed={active}
                onClick={() => setPickedNear(i - 1)}
                className={`w-full text-left min-h-[2.75rem] px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                  active ? 'border-dj-accent bg-dj-accent/10' : 'border-dj-line bg-dj-bg'
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate">{n.place.name[language].split(' (')[0]}</span>
                  <span className="block text-[0.75rem] text-dj-muted truncate">
                    {[
                      n.distanceKm >= 0.05 ? formatDistanceKm(n.distanceKm, language) : '',
                      n.place.pincode ? `${L('ପିନ୍', 'पिन', 'PIN')} ${localDigits(n.place.pincode, language)}` : '',
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                </span>
                {active && <Check className="w-4 h-4 shrink-0 text-dj-accent" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
