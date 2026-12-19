import React, { useMemo } from 'react';
import type { PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  filterDistrictPlaces,
  type DistrictPlaceEntry,
  type GeoTrilingualLabel,
  type IndiaDistrictCentroid,
} from '../../core/geo/indiaOfflineSearch';
import { localDigits } from './LocationGpsCard';
import { MapPin, Search, ChevronRight, ChevronLeft, Crosshair } from 'lucide-react';

export interface DistrictPlacesStepProps {
  language: 'or' | 'hi' | 'en';
  district: IndiaDistrictCentroid;
  stateLabel: GeoTrilingualLabel;
  places: DistrictPlaceEntry[] | null;
  query: string;
  onQuery: (q: string) => void;
  onBack: () => void;
  onUseWholeDistrict: () => void;
  onChoose: (place: PlaceLocation) => void;
}

/** Shown after a district is tapped: every PIN area / town / village of it, each with its own point. */
export const DistrictPlacesStep: React.FC<DistrictPlacesStepProps> = ({
  language,
  district,
  stateLabel,
  places,
  query,
  onQuery,
  onBack,
  onUseWholeDistrict,
  onChoose,
}) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const shown = useMemo(() => (places ? filterDistrictPlaces(places, query, 80) : []), [places, query]);
  const villageCount = useMemo(() => (places ? places.reduce((n, e) => n + e.villages.length, 0) : 0), [places]);
  const name = district[language];
  return (
    <div data-testid="district-places-step" className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="district-places-back"
          onClick={onBack}
          aria-label={L('ଜିଲ୍ଲା ତାଲିକାକୁ ଫେରନ୍ତୁ', 'ज़िलों की सूची पर लौटें', 'Back to the districts')}
          className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-dj-surface border border-dj-line cursor-pointer active:scale-95"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug truncate">{name}</h3>
          <p className="text-[0.75rem] text-dj-muted leading-snug truncate">{stateLabel[language]}</p>
        </div>
      </div>

      <button
        type="button"
        data-testid="modal-apply-district-btn"
        onClick={onUseWholeDistrict}
        className="w-full min-h-[3rem] px-3 rounded-2xl border border-dj-accent/50 text-dj-accent text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
      >
        <Crosshair className="w-4 h-4 shrink-0" />
        {L(`ଗାଁ ଜଣା ନାହିଁ? ${name} ଜିଲ୍ଲା ସଦର ବାଛନ୍ତୁ`, `गाँव नहीं मिला? ${name} ज़िला मुख्यालय चुनें`, `Village not listed? Use ${name} district centre`)}
      </button>

      <label className="relative block">
        <span className="sr-only">{L('ଏହି ଜିଲ୍ଲାରେ ଖୋଜନ୍ତୁ', 'इस ज़िले में खोजें', 'Search in this district')}</span>
        <Search className="w-5 h-5 text-dj-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          data-testid="district-place-filter"
          enterKeyHint="search"
          maxLength={60}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={L('ଗାଁ, ବ୍ଲକ୍, ତହସିଲ୍ କିମ୍ବା PIN', 'गाँव, ब्लॉक, तहसील या पिनकोड', 'Village, block, tehsil or PIN')}
          className="w-full min-h-[3rem] pl-10 pr-3 rounded-2xl bg-dj-surface border border-dj-line focus:border-dj-accent focus:outline-none text-base text-dj-text placeholder:text-dj-muted"
        />
      </label>

      {places == null ? (
        <p className="text-center py-6 text-sm text-dj-muted">{L('ତାଲିକା ଖୋଲୁଛି…', 'सूची खुल रही है…', 'Opening the list…')}</p>
      ) : (
        <>
          <p className="text-[0.75rem] text-dj-muted px-1">
            {query.trim()
              ? L(`${localDigits(shown.length, 'or')} ଟି ମିଳିଲା`, `${localDigits(shown.length, 'hi')} मिले`, `${shown.length} found`)
              : L(
                  `${localDigits(places.length, 'or')} PIN ଅଞ୍ଚଳ ଓ ସହର • ${localDigits(villageCount, 'or')} ଗାଁ / ଡାକଘର`,
                  `${localDigits(places.length, 'hi')} पिन क्षेत्र व कस्बे • ${localDigits(villageCount, 'hi')} गाँव / डाकघर`,
                  `${places.length} PIN areas and towns • ${villageCount} villages / post offices`
                )}
          </p>
          <div data-testid="district-places-list" className="space-y-1.5">
            {shown.map((e) => (
              <button
                key={e.place.id}
                type="button"
                data-testid="district-place-row"
                onClick={() => onChoose(e.place)}
                className="w-full text-left min-h-[3rem] px-3 py-2 rounded-xl bg-dj-surface hover:bg-dj-surface-2 border border-dj-line flex items-center gap-3 cursor-pointer"
              >
                <MapPin className="w-4 h-4 shrink-0 text-dj-accent" />
                <span className="flex-1 min-w-0">
                  <span className="block text-[0.9375rem] font-semibold truncate">{e.place.name[language]}</span>
                  <span className="block text-[0.75rem] text-dj-muted truncate">
                    {[
                      e.place.pincode ? `${L('ପିନ୍', 'पिन', 'PIN')} ${localDigits(e.place.pincode, language)}` : L('ସହର', 'कस्बा', 'Town'),
                      e.villages.slice(0, 3).join(', ') + (e.villages.length > 3 ? ` +${localDigits(e.villages.length - 3, language)}` : ''),
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" />
              </button>
            ))}
            {query.trim() && shown.length === 0 && (
              <p className="text-center py-4 text-sm text-dj-muted">
                {L(
                  'ମିଳିଲା ନାହିଁ। ଇଂରାଜୀ ବନାନ କିମ୍ବା PIN ଦେଖନ୍ତୁ, ନଚେତ୍ ଉପରୁ ଜିଲ୍ଲା ସଦର ବାଛନ୍ତୁ।',
                  'नहीं मिला। अंग्रेज़ी स्पेलिंग या पिनकोड लिखकर देखें, या ऊपर से ज़िला मुख्यालय चुनें।',
                  'Not found. Try the English spelling or the PIN, or use the district centre above.'
                )}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
