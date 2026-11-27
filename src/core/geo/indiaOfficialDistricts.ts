import { EAST_NE_DISTRICTS } from './districts/eastNortheastDistricts';
import { NORTH_DISTRICTS } from './districts/northDistricts';
import { WEST_CENTRAL_DISTRICTS } from './districts/westCentralDistricts';
import { SOUTH_UTS_DISTRICTS } from './districts/southUtsDistricts';
import type { OfficialDistrictEntry, OfficialStateDistrictMap } from './districts/types';

export type { OfficialDistrictEntry } from './districts/types';

const COMBINED_RAW: OfficialStateDistrictMap = {
  ...EAST_NE_DISTRICTS,
  ...NORTH_DISTRICTS,
  ...WEST_CENTRAL_DISTRICTS,
  ...SOUTH_UTS_DISTRICTS,
};

const sortedStates = Object.keys(COMBINED_RAW).sort((a, b) => a.localeCompare(b));

export const OFFICIAL_INDIA_DISTRICTS_BY_STATE: OfficialStateDistrictMap = Object.fromEntries(
  sortedStates.map((st) => [
    st,
    [...COMBINED_RAW[st]].sort((a, b) => a.en.localeCompare(b.en)),
  ])
);

export const OFFICIAL_TOTAL_STATES: number = sortedStates.length;

export const OFFICIAL_TOTAL_DISTRICTS: number = sortedStates.reduce(
  (acc, st) => acc + OFFICIAL_INDIA_DISTRICTS_BY_STATE[st].length,
  0
);

export interface FlatOfficialDistrictRecord extends OfficialDistrictEntry {
  stateEn: string;
  enLow: string;
  hiLow: string;
  orLow: string;
  aliasesLow: string[];
}

export const ALL_OFFICIAL_DISTRICTS_FLAT: readonly FlatOfficialDistrictRecord[] = sortedStates.flatMap(
  (stateEn) =>
    OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn].map((d) => ({
      ...d,
      stateEn,
      enLow: d.en.toLowerCase(),
      hiLow: d.hi.toLowerCase(),
      orLow: d.or.toLowerCase(),
      aliasesLow: (d.aliases || []).map((a) => a.toLowerCase()),
    }))
);

const STATE_LOOKUP_LOWER = new Map<string, string>();
for (const st of sortedStates) {
  STATE_LOOKUP_LOWER.set(st.toLowerCase(), st);
}

const STATE_DISTRICT_RESOLVER = new Map<
  string,
  { stateEn: string; district: OfficialDistrictEntry }
>();

// Specific cross-state administrative corrections in legacy GeoNames postal data:
// Peddapalli (Telangana, formed 2016) was listed under Andhra Pradesh in pre-bifurcation GeoNames tables.
const CROSS_STATE_CORRECTIONS: Record<string, { targetState: string; targetDist: string }> = {
  'andhra pradesh|peddapalli': { targetState: 'Telangana', targetDist: 'Peddapalli' },
};

// Direct unambiguously-identifiable canonical district names / postal aliases for localizeGeoText()
export const UNAMBIGUOUS_DISTRICT_LABELS = new Map<string, OfficialDistrictEntry>();

for (const st of sortedStates) {
  const stLow = st.toLowerCase();
  for (const dist of OFFICIAL_INDIA_DISTRICTS_BY_STATE[st]) {
    const keys = [dist.en, ...(dist.aliases || [])];
    for (const k of keys) {
      const kLow = k.trim().toLowerCase();
      if (!kLow) continue;
      STATE_DISTRICT_RESOLVER.set(`${stLow}|${kLow}`, { stateEn: st, district: dist });
      if (!UNAMBIGUOUS_DISTRICT_LABELS.has(kLow)) {
        UNAMBIGUOUS_DISTRICT_LABELS.set(kLow, dist);
      }
    }
  }
}

// Explicit postal-disambiguation tags from GeoNames IN.txt -> exact District entry
const POSTAL_TAG_EXACT: Array<[string, string, string]> = [
  ['aurangabad(bh)', 'Bihar', 'Aurangabad'],
  ['aurangabad(mh)', 'Maharashtra', 'Chhatrapati Sambhajinagar'],
  ['bijapur(cgh)', 'Chhattisgarh', 'Bijapur'],
  ['bilaspur(cgh)', 'Chhattisgarh', 'Bilaspur'],
  ['bilaspur (hp)', 'Himachal Pradesh', 'Bilaspur'],
  ['hamirpur(hp)', 'Himachal Pradesh', 'Hamirpur'],
  ['raigarh(mh)', 'Maharashtra', 'Raigad'],
  ['sainkheda', 'Madhya Pradesh', 'Narsinghpur'],
];
for (const [aliasLow, targetState, targetDist] of POSTAL_TAG_EXACT) {
  const hit = STATE_DISTRICT_RESOLVER.get(`${targetState.toLowerCase()}|${targetDist.toLowerCase()}`);
  if (hit) {
    UNAMBIGUOUS_DISTRICT_LABELS.set(aliasLow, hit.district);
  }
}

/**
 * Resolves a raw GeoNames state + district string into the canonical LGD State and District entry.
 */
export function resolveCanonicalDistrictAndState(
  rawDistEn: string,
  rawStateEn: string
): { stateEn: string; district?: OfficialDistrictEntry } {
  const stClean = (rawStateEn || '').trim();
  const distClean = (rawDistEn || '').trim();
  const canonicalState = STATE_LOOKUP_LOWER.get(stClean.toLowerCase()) || stClean;

  if (!distClean) {
    return { stateEn: canonicalState };
  }

  const stLow = canonicalState.toLowerCase();
  const distLow = distClean.toLowerCase();
  const cross = CROSS_STATE_CORRECTIONS[`${stLow}|${distLow}`];
  if (cross) {
    const corrected = STATE_DISTRICT_RESOLVER.get(
      `${cross.targetState.toLowerCase()}|${cross.targetDist.toLowerCase()}`
    );
    if (corrected) return corrected;
  }

  const direct = STATE_DISTRICT_RESOLVER.get(`${stLow}|${distLow}`);
  if (direct) return direct;

  // Normalized whitespace/punctuation retry
  const normDist = distLow.replace(/[().]/g, ' ').replace(/\s+/g, ' ').trim();
  const normDirect = STATE_DISTRICT_RESOLVER.get(`${stLow}|${normDist}`);
  if (normDirect) return normDirect;

  return { stateEn: canonicalState };
}

export function getOfficialDistrictsForState(stateEn: string): readonly OfficialDistrictEntry[] {
  const exact = OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn];
  if (exact) return exact;
  const canonical = STATE_LOOKUP_LOWER.get((stateEn || '').trim().toLowerCase());
  return canonical ? OFFICIAL_INDIA_DISTRICTS_BY_STATE[canonical] || [] : [];
}
