// ============================================================================
//  India Post offices (every head, sub and branch office — ~1.65 lakh) with their own
//  coordinates, matched 100% offline. Source: India Post "All India Pincode Directory"
//  (Department of Posts, Govt. of India, data.gov.in, Government Open Data License – India),
//  cleaned by scripts/build_india_post_offices.ts (placeholder points and points outside their
//  own district removed). Used to put each PIN at its real place, to name the village / post
//  office a GPS point is in, and to search villages with spelling mistakes.
// ============================================================================

import { OFFICIAL_INDIA_DISTRICTS_BY_STATE } from './indiaOfficialDistricts';

export type OfficeType = 'h' | 's' | 'b';
/** exact = the office's own point; pin = its PIN area's centre; district = district centre. */
export type OfficePrecision = 'exact' | 'pin' | 'district';

export interface PostOffice {
  pin: string;
  /** Office / village name as India Post writes it (B.O / S.O removed). */
  name: string;
  type: OfficeType;
  stateEn: string;
  districtEn: string;
  lat: number;
  lon: number;
  precision: OfficePrecision;
}

export interface PinCentre {
  pin: string;
  stateEn: string;
  districtEn: string;
  lat: number;
  lon: number;
  /** True when no office of this PIN has its own point (centre = district centre). */
  districtOnly: boolean;
  /** Name of the PIN's head / sub office (the delivery town). */
  mainOffice: string;
}

interface PostOfficeIndex {
  offices: PostOffice[];
  byPin: Map<string, PostOffice[]>;
  pinCentres: Map<string, PinCentre>;
  /** 0.1° grid of offices that have their own point. */
  grid: Map<number, number[]>;
  /** Phonetic key → office indexes (for search). */
  keys: string[];
}

let indexPromise: Promise<PostOfficeIndex> | null = null;

const cellOf = (lat: number, lon: number) => Math.floor(lat * 10) * 4000 + Math.floor(lon * 10);

/** Builds the index from the generated data (exported for tests with a small sample). */
export function buildPostOfficeIndex(data: string, districts: readonly string[]): PostOfficeIndex {
  const offices: PostOffice[] = [];
  const byPin = new Map<string, PostOffice[]>();
  const pinCentres = new Map<string, PinCentre>();
  const grid = new Map<number, number[]>();
  const keys: string[] = [];
  const dist = (i: number | null) => {
    const k = i == null || Number.isNaN(i) ? '' : districts[i] || '';
    const bar = k.indexOf('|');
    return bar < 0 ? { stateEn: '', districtEn: '' } : { stateEn: k.slice(0, bar), districtEn: k.slice(bar + 1) };
  };
  for (const line of data.split('\n')) {
    if (!line) continue;
    const parts = line.split('|');
    if (parts.length < 6) continue;
    const pin = parts[0];
    const pd = dist(parts[1] === '' ? null : parseInt(parts[1], 10));
    const bLat = parseInt(parts[2], 10);
    const bLon = parseInt(parts[3], 10);
    const districtOnly = parts[4] === 'd';
    const list: PostOffice[] = [];
    let mainOffice = '';
    for (const raw of parts.slice(5).join('|').split(';')) {
      const tilde = raw.lastIndexOf('~');
      if (tilde < 0) continue;
      let name = raw.slice(0, tilde);
      let od = pd;
      const at = name.lastIndexOf('@');
      if (at > 0) {
        od = dist(parseInt(name.slice(at + 1), 10));
        name = name.slice(0, at);
      }
      const rest = raw.slice(tilde + 1);
      const type = (rest[0] as OfficeType) || 'b';
      const pos = rest.slice(1);
      let lat = bLat / 1e4;
      let lon = bLon / 1e4;
      let precision: OfficePrecision = districtOnly ? 'district' : 'pin';
      if (pos !== 'p' && pos !== 'd') {
        const [dl, dn] = pos.split(',').map((v) => parseInt(v, 10));
        if (Number.isFinite(dl) && Number.isFinite(dn)) {
          lat = (bLat + dl) / 1e4;
          lon = (bLon + dn) / 1e4;
          precision = 'exact';
        }
      } else if (pos === 'd') precision = 'district';
      const o: PostOffice = { pin, name, type, stateEn: od.stateEn || pd.stateEn, districtEn: od.districtEn || pd.districtEn, lat, lon, precision };
      const i = offices.length;
      offices.push(o);
      keys.push(placeKey(name));
      list.push(o);
      if (!mainOffice && type !== 'b') mainOffice = name;
      if (precision === 'exact') {
        const c = cellOf(lat, lon);
        const cell = grid.get(c);
        if (cell) cell.push(i);
        else grid.set(c, [i]);
      }
    }
    byPin.set(pin, list);
    pinCentres.set(pin, {
      pin,
      stateEn: pd.stateEn,
      districtEn: pd.districtEn,
      lat: bLat / 1e4,
      lon: bLon / 1e4,
      districtOnly,
      mainOffice: mainOffice || list[0]?.name || '',
    });
  }
  return { offices, byPin, pinCentres, grid, keys };
}

/** Loads the post-office data once (a separate chunk, only when a place is looked up). */
export function loadPostOfficeIndex(): Promise<PostOfficeIndex> {
  if (!indexPromise) {
    indexPromise = import('./indiaPostOffices').then((m) => buildPostOfficeIndex(m.POST_OFFICE_DATA, m.POST_OFFICE_DISTRICTS));
  }
  return indexPromise;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Spelling-tolerant key of a place name: "Jagatsinghpur", "jagatsingpur", "Jagatsinghapur"
 * and "Jagat Singh Pur" give the same key; "Paradeep" = "Paradip", "Kujanga" = "Kujang".
 */
export function placeKey(text: string): string {
  let s = (text || '').toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
  s = s
    .replace(/ee|ie|ea/g, 'i')
    .replace(/oo|ou/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/ck/g, 'k')
    .replace(/c(?!h)/g, 'k')
    .replace(/([bcdfgjklmnpqrstvz])h/g, '$1')
    .replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1');
  // Vowel lengths and the inherent "a" are written loosely: keep consonants and the first vowel.
  return s.charAt(0) + s.slice(1).replace(/[aeiou]/g, '');
}

/** Edit distance with an early stop (for "did you mean"). */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

export interface NearOffice {
  office: PostOffice;
  distanceKm: number;
}

/** Offices with their own point nearest to a GPS point (up to `maxKm`), nearest first. */
export async function nearestPostOffices(lat: number, lon: number, k = 6, maxKm = 30): Promise<NearOffice[]> {
  const idx = await loadPostOfficeIndex();
  const found: NearOffice[] = [];
  const reach = Math.ceil(maxKm / 11) + 1;
  const cy = Math.floor(lat * 10);
  const cx = Math.floor(lon * 10);
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const cell = idx.grid.get((cy + dy) * 4000 + (cx + dx));
      if (!cell) continue;
      for (const i of cell) {
        const o = idx.offices[i];
        const d = haversineKm(lat, lon, o.lat, o.lon);
        if (d <= maxKm) found.push({ office: o, distanceKm: d });
      }
    }
  }
  found.sort((a, b) => a.distanceKm - b.distanceKm);
  // One row per name (a village can have an S.O and a B.O of the same name).
  const seen = new Set<string>();
  const out: NearOffice[] = [];
  for (const f of found) {
    const key = f.office.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(f);
    if (out.length >= k) break;
  }
  return out;
}

export async function getPinCentre(pin: string): Promise<PinCentre | null> {
  return (await loadPostOfficeIndex()).pinCentres.get(pin) || null;
}

/** Every office of a PIN: the head / sub office first, then branch offices A–Z. */
export async function getPinOffices(pin: string): Promise<PostOffice[]> {
  return (await loadPostOfficeIndex()).byPin.get(pin) || [];
}

/** Synchronous access once loaded (used by the offline catalog to fix its PIN points). */
export async function getAllPinCentres(): Promise<Map<string, PinCentre>> {
  return (await loadPostOfficeIndex()).pinCentres;
}

export interface OfficeSearchHit {
  office: PostOffice;
  /** 0 = same spelling, 1 = same sound (different spelling), 2 = near spelling. */
  closeness: 0 | 1 | 2;
}

/**
 * Finds villages / post offices by name, tolerant of spelling: exact name first, then the
 * same-sounding names, then names one or two letters off. Prefers offices with their own point.
 */
export async function searchPostOffices(query: string, limit = 20): Promise<OfficeSearchHit[]> {
  const q = (query || '').trim().toLowerCase();
  if (q.length < 3 || !/[a-z]/.test(q)) return [];
  const idx = await loadPostOfficeIndex();
  const key = placeKey(q);
  const hits: OfficeSearchHit[] = [];
  const pushed = new Set<number>();
  const add = (i: number, closeness: 0 | 1 | 2) => {
    if (pushed.has(i)) return;
    pushed.add(i);
    hits.push({ office: idx.offices[i], closeness });
  };
  for (let i = 0; i < idx.offices.length; i++) {
    const n = idx.offices[i].name.toLowerCase();
    if (n === q || n.startsWith(q + ' ')) add(i, 0);
  }
  if (key.length >= 3) {
    for (let i = 0; i < idx.keys.length; i++) {
      if (idx.keys[i] === key) add(i, 1);
    }
    if (hits.length < limit && key.length >= 4) {
      const max = key.length >= 6 ? 2 : 1;
      for (let i = 0; i < idx.keys.length; i++) {
        const k = idx.keys[i];
        if (Math.abs(k.length - key.length) > max || k[0] !== key[0]) continue;
        if (editDistance(k, key, max) <= max) add(i, 2);
      }
    }
  }
  const precRank = { exact: 0, pin: 1, district: 2 } as const;
  const typeRank = { h: 0, s: 1, b: 2 } as const;
  hits.sort(
    (a, b) =>
      a.closeness - b.closeness ||
      precRank[a.office.precision] - precRank[b.office.precision] ||
      typeRank[a.office.type] - typeRank[b.office.type] ||
      a.office.name.localeCompare(b.office.name)
  );
  return hits.slice(0, limit);
}

/** Official headquarters point of a district (fallback when a PIN has no own point). */
export function officialDistrictHq(stateEn: string, districtEn: string): { lat: number; lon: number } | null {
  const d = (OFFICIAL_INDIA_DISTRICTS_BY_STATE[stateEn] || []).find((x) => x.en === districtEn);
  return d ? { lat: d.lat, lon: d.lon } : null;
}
