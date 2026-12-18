import React, { useEffect, useMemo, useState } from 'react';
import type { PlaceLocation } from '../../core/jataka/odisha_geography_db';
import {
  getAllIndiaStatesSync,
  getDistrictsForStateSync,
  getPlacesInDistrictAsync,
  getStateTrilingualLabelSync,
  type DistrictPlaceEntry,
  type IndiaDistrictCentroid,
} from '../../core/geo/indiaOfflineSearch';
import { buildDistrictLocationId } from '../../core/panjika/odia_calendar_engine';
import { BottomSheet } from '../ui/BottomSheet';
import { DistrictPlacesStep } from './DistrictPlacesStep';
import { ChevronRight } from 'lucide-react';

interface DistrictBrowseSheetProps {
  open: boolean;
  onClose: () => void;
  language: 'or' | 'hi' | 'en';
  /** State to open on (the birth place's state when one is set). */
  startStateEn?: string;
  onChoose: (place: PlaceLocation) => void;
  /** Own Android-back key, so the sheet closes before the screen behind it. */
  backKey: string;
}

/** A district as a place: its official centre point. */
export function districtAsPlace(d: IndiaDistrictCentroid): PlaceLocation {
  const label = { en: d.en, hi: d.hi, or: d.or };
  return {
    id: buildDistrictLocationId(d.stateEn, d.en),
    name: label,
    district: label,
    state: getStateTrilingualLabelSync(d.stateEn),
    latitude: d.lat,
    longitude: d.lon,
    timezone: 5.5,
  };
}

/**
 * Birth place by list, with no GPS: state → district → every PIN area / village of it.
 * Used by the Kundali and Marriage Match birth forms; the top-bar city is never touched.
 */
export const DistrictBrowseSheet: React.FC<DistrictBrowseSheetProps> = ({
  open,
  onClose,
  language,
  startStateEn,
  onChoose,
  backKey,
}) => {
  const L = (or: string, hi: string, en: string) => (language === 'or' ? or : language === 'hi' ? hi : en);
  const states = useMemo(() => getAllIndiaStatesSync(), []);
  const [stateEn, setStateEn] = useState<string>('Odisha');
  const [district, setDistrict] = useState<IndiaDistrictCentroid | null>(null);
  const [places, setPlaces] = useState<DistrictPlaceEntry[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setStateEn(startStateEn && states.some((s) => s.en === startStateEn) ? startStateEn : 'Odisha');
    setDistrict(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!district) {
      setPlaces(null);
      return;
    }
    let cancelled = false;
    setPlaces(null);
    setQuery('');
    getPlacesInDistrictAsync(district.stateEn, district.en)
      .then((list) => !cancelled && setPlaces(list))
      .catch(() => !cancelled && setPlaces([]));
    return () => {
      cancelled = true;
    };
  }, [district]);

  const districts = useMemo(() => getDistrictsForStateSync(stateEn), [stateEn]);
  const choose = (place: PlaceLocation) => {
    onChoose(place);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={L('ଜନ୍ମ ସ୍ଥାନ: ଜିଲ୍ଲା ଓ ଗାଁ', 'जन्म स्थान: ज़िला और गाँव', 'Birth place: district and village')}
      closeLabel={L('ବନ୍ଦ କରନ୍ତୁ', 'बंद करें', 'Close')}
      testId="district-browse-sheet"
      backKey={backKey}
    >
      {district ? (
        <DistrictPlacesStep
          language={language}
          district={district}
          stateLabel={getStateTrilingualLabelSync(district.stateEn)}
          places={places}
          query={query}
          onQuery={setQuery}
          onBack={() => setDistrict(null)}
          onUseWholeDistrict={() => choose(districtAsPlace(district))}
          onChoose={choose}
        />
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className="block text-sm font-semibold mb-1">
              {L('ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ', 'राज्य / केंद्र शासित प्रदेश', 'State / Union Territory')}
            </span>
            <select
              data-testid="district-browse-state"
              value={stateEn}
              onChange={(e) => setStateEn(e.target.value)}
              className="w-full min-h-[3rem] px-3 rounded-2xl bg-dj-surface border border-dj-line focus:border-dj-accent focus:outline-none text-base text-dj-text cursor-pointer"
            >
              {states.map((st) => (
                <option key={st.en} value={st.en}>
                  {st[language]}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {districts.map((d) => (
              <button
                key={d.en}
                type="button"
                data-testid="district-browse-district"
                onClick={() => setDistrict(d)}
                className="text-left min-h-[3rem] px-3 py-2 rounded-xl bg-dj-surface hover:bg-dj-surface-2 border border-dj-line text-[0.9375rem] font-medium leading-snug cursor-pointer break-words"
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="min-w-0">{d[language]}</span>
                  <ChevronRight className="w-4 h-4 shrink-0 text-dj-muted" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
