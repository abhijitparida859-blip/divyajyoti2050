import { EAST_NE_DISTRICTS } from './districts/eastNortheastDistricts';
import { NORTH_DISTRICTS } from './districts/northDistricts';
import { WEST_CENTRAL_DISTRICTS } from './districts/westCentralDistricts';
import { SOUTH_UTS_DISTRICTS } from './districts/southUtsDistricts';
import { DISTRICT_HEADQUARTERS } from './districtHeadquarters';
import type { OfficialDistrictEntry, OfficialStateDistrictMap } from './districts/types';

export type { OfficialDistrictEntry } from './districts/types';

const COMBINED_RAW: OfficialStateDistrictMap = {
  ...EAST_NE_DISTRICTS,
  ...NORTH_DISTRICTS,
  ...WEST_CENTRAL_DISTRICTS,
  ...SOUTH_UTS_DISTRICTS,
};

const sortedStates = Object.keys(COMBINED_RAW).sort((a, b) => a.localeCompare(b));

/** lat / lon of a district = its headquarters town; the middle of its area stays in midLat / midLon. */
const atHeadquarters = (stateEn: string, d: OfficialDistrictEntry): OfficialDistrictEntry => {
  const hq = DISTRICT_HEADQUARTERS[`${stateEn}|${d.en}`];
  return hq ? { ...d, hq: hq[0], lat: hq[1], lon: hq[2], midLat: d.lat, midLon: d.lon } : d;
};

export const OFFICIAL_INDIA_DISTRICTS_BY_STATE: OfficialStateDistrictMap = Object.fromEntries(
  sortedStates.map((st) => [
    st,
    COMBINED_RAW[st].map((d) => atHeadquarters(st, d)).sort((a, b) => a.en.localeCompare(b.en)),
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

/** How near a point is to a district (squared degrees): to its headquarters or the middle of its area. */
export function districtNearness(d: OfficialDistrictEntry, lat: number, lon: number): number {
  const c = Math.cos((lat * Math.PI) / 180);
  const at = (a: number, b: number) => (a - lat) ** 2 + ((b - lon) * c) ** 2;
  const hq = at(d.lat, d.lon);
  return d.midLat == null || d.midLon == null ? hq : Math.min(hq, at(d.midLat, d.midLon));
}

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

function slugTokenLocal(val: string): string {
  return (
    (val || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'loc'
  );
}

function stripLocationDecorators(val?: string): string {
  return (val || '')
    .replace(/\s*•\s*(?:PIN\s*)?\d{6}.*$/i, '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const KNOWN_HUB_TO_DISTRICT_EN: Record<string, string> = {
  bhubaneswar: 'Khordha',
  konark: 'Puri',
  puri: 'Puri',
  paralakhemundi: 'Gajapati',
  bhawanipatna: 'Kalahandi',
  phulbani: 'Kandhamal',
  baripada: 'Mayurbhanj',
  berhampur: 'Ganjam',
  brahmapur: 'Ganjam',
  rourkela: 'Sundargarh',
  jeypore: 'Koraput',
  sonepur: 'Subarnapur',
  keonjhar: 'Kendujhar',
  mumbai: 'Mumbai City',
  bombay: 'Mumbai City',
  itanagar: 'Papum Pare',
  imphal: 'Imphal West',
  shillong: 'East Khasi Hills',
  agartala: 'West Tripura',
  dispur: 'Kamrup Metropolitan',
  guwahati: 'Kamrup Metropolitan',
  panaji: 'North Goa',
  panjim: 'North Goa',
  kochi: 'Ernakulam',
  trivandrum: 'Thiruvananthapuram',
  'port blair': 'South Andaman',
  silvassa: 'Dadra and Nagar Haveli',
  kavaratti: 'Lakshadweep',
  'new delhi': 'New Delhi',
  delhi: 'New Delhi',
  gurugram: 'Gurugram',
  gurgaon: 'Gurugram',
  bengaluru: 'Bengaluru Urban',
  bangalore: 'Bengaluru Urban',
};

/**
 * Resolves any location (preset hub, dist_* id, PIN/village record, or GPS coords)
 * strictly to its canonical Official LGD District inside `stateEn`.
 */
export function findMatchingOfficialDistrictForLocation(
  stateEn: string,
  loc?: {
    id?: string;
    nameEn?: string;
    nameHi?: string;
    nameOr?: string;
    districtEn?: string;
    districtOr?: string;
    lat?: number;
    lon?: number;
  } | null
): OfficialDistrictEntry | undefined {
  const canonicalState =
    STATE_LOOKUP_LOWER.get((stateEn || '').trim().toLowerCase()) || stateEn;
  const districts = getOfficialDistrictsForState(canonicalState);
  if (!districts.length) return undefined;
  if (!loc) return districts[0];

  const stateSlug = slugTokenLocal(canonicalState);
  const idLower = (loc.id || '').trim().toLowerCase();
  if (idLower.startsWith('dist_')) {
    const exactIdHit = districts.find(
      (d) => `dist_${stateSlug}_${slugTokenLocal(d.en)}` === idLower
    );
    if (exactIdHit) return exactIdHit;
  }

  const candidateTexts = [
    loc.districtEn,
    loc.districtOr,
    stripLocationDecorators(loc.nameEn),
    stripLocationDecorators(loc.nameOr),
    stripLocationDecorators(loc.nameHi),
    (loc.id || '').replace(/^in_/, '').replace(/_/g, ' '),
  ]
    .map((x) => (x || '').trim().toLowerCase())
    .filter(Boolean);

  for (const cand of candidateTexts) {
    const mappedEn = KNOWN_HUB_TO_DISTRICT_EN[cand];
    if (mappedEn) {
      const hubHit = districts.find((d) => d.en.toLowerCase() === mappedEn.toLowerCase());
      if (hubHit) return hubHit;
    }
    const exactHit = districts.find(
      (d) =>
        d.en.toLowerCase() === cand ||
        d.hi.toLowerCase() === cand ||
        d.or.toLowerCase() === cand ||
        (d.aliases || []).some((a) => a.toLowerCase() === cand)
    );
    if (exactHit) return exactHit;
  }

  if (typeof loc.lat === 'number' && typeof loc.lon === 'number' && Number.isFinite(loc.lat) && Number.isFinite(loc.lon)) {
    let best = districts[0];
    let minD = Infinity;
    for (const d of districts) {
      const dist = districtNearness(d, loc.lat, loc.lon);
      if (dist < minD) {
        minD = dist;
        best = d;
      }
    }
    return best;
  }

  return districts[0];
}
