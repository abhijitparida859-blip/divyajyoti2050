/**
 * Builds src/core/geo/indiaPostOffices.ts from the India Post "All India Pincode Directory"
 * (Department of Posts, Govt. of India, published on data.gov.in under the Government Open
 * Data License – India). The copy used is the JSON-lines file shipped inside the `indiapins`
 * Python package (MIT, data as of 21 Feb 2026): `pip download indiapins --no-deps`, unzip the
 * wheel and `bzcat indiapins/pins.json.bz2 > pins.json`.
 *
 * Run:  npx vite-node scripts/build_india_post_offices.ts -- <path-to-pins.json>
 *
 * Cleaning (the raw file has errors that would move the Panchang to the wrong place):
 *  1. Coordinates outside India's box are dropped.
 *  2. A point shared by 5+ offices is a placeholder (e.g. 386 Samastipur villages on one
 *     point, Bihar's Aurangabad offices on Maharashtra's Aurangabad) and is dropped.
 *  3. A point far from the other offices of its own district, or > 200 km from the
 *     district's official headquarters, is dropped.
 *  Offices left without a point use their PIN's centre (flag p) or the district's (flag d).
 *  District names are mapped to the app's official 36-state district list.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  OFFICIAL_INDIA_DISTRICTS_BY_STATE,
  resolveCanonicalDistrictAndState,
} from '../src/core/geo/indiaOfficialDistricts';

const src = process.argv.slice(2).filter((a) => a !== '--')[0];
if (!src) throw new Error('usage: vite-node scripts/build_india_post_offices.ts -- pins.json');

interface Raw {
  Name: string;
  Pincode: number;
  BranchType: string;
  District: string | null;
  State: string | null;
  Latitude: number | null;
  Longitude: number | null;
}

/** Postal district names that differ from the official list. Key: STATE|DISTRICT (upper case). */
const DISTRICT_ALIASES: Record<string, [string, string]> = {
  'TELANGANA|KUMURAM BHEEM ASIFABAD': ['Telangana', 'Komaram Bheem Asifabad'],
  'TELANGANA|JAGITIAL': ['Telangana', 'Jagtial'],
  'TELANGANA|JANGOAN': ['Telangana', 'Jangaon'],
  'TELANGANA|JAYASHANKAR BHUPALAPALLY': ['Telangana', 'Jayashankar Bhupalpally'],
  'ANDHRA PRADESH|VISAKHAPATANAM': ['Andhra Pradesh', 'Visakhapatnam'],
  'ASSAM|KAMRUP METRO': ['Assam', 'Kamrup Metropolitan'],
  'ASSAM|SOUTH SALMARA MANCACHAR': ['Assam', 'South Salmara-Mankachar'],
  'JHARKHAND|EAST SINGHBUM': ['Jharkhand', 'East Singhbhum'],
  'KARNATAKA|VIJAYNAGAR': ['Karnataka', 'Vijayanagara'],
  'KARNATAKA|CHIKKABALLAPURA': ['Karnataka', 'Chikkaballapur'],
  'KARNATAKA|CHAMARAJANAGARA': ['Karnataka', 'Chamarajanagar'],
  'HIMACHAL PRADESH|LAHUL AND SPITI': ['Himachal Pradesh', 'Lahaul and Spiti'],
  'LADAKH|LEH LADAKH': ['Ladakh', 'Leh'],
  'GUJARAT|DEVBHUMI DWARKA': ['Gujarat', 'Devbhoomi Dwarka'],
  'GUJARAT|CHHOTAUDEPUR': ['Gujarat', 'Chhota Udaipur'],
  'GUJARAT|AHMADABAD': ['Gujarat', 'Ahmedabad'],
  'GUJARAT|ARVALLI': ['Gujarat', 'Aravalli'],
  'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU|DAMAN': ['Dadra and Nagar Haveli and Daman and Diu', 'Daman'],
  'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU|DIU': ['Dadra and Nagar Haveli and Daman and Diu', 'Diu'],
  'THE DADRA AND NAGAR HAVELI AND DAMAN AND DIU|DADRA AND NAGAR HAVELI': ['Dadra and Nagar Haveli and Daman and Diu', 'Dadra and Nagar Haveli'],
  'HARYANA|CHARKI DADRI': ['Haryana', 'Charkhi Dadri'],
  'CHHATTISGARH|GARIYABAND': ['Chhattisgarh', 'Gariaband'],
  'DELHI|NORTH EAST': ['Delhi', 'North East Delhi'],
  'DELHI|NORTH': ['Delhi', 'North Delhi'],
  'DELHI|NORTH WEST': ['Delhi', 'North West Delhi'],
  'DELHI|SOUTH': ['Delhi', 'South Delhi'],
  'DELHI|WEST': ['Delhi', 'West Delhi'],
  'DELHI|SOUTH WEST': ['Delhi', 'South West Delhi'],
  'DELHI|EAST': ['Delhi', 'East Delhi'],
  'DELHI|CENTRAL': ['Delhi', 'Central Delhi'],
  'DELHI|SOUTH EAST': ['Delhi', 'South East Delhi'],
  'PUNJAB|FIROZEPUR': ['Punjab', 'Ferozepur'],
  'PUNJAB|SHAHID BHAGAT SINGH NAGAR': ['Punjab', 'Shaheed Bhagat Singh Nagar'],
  'PUNJAB|S.A.S NAGAR': ['Punjab', 'Sahibzada Ajit Singh Nagar'],
  'ODISHA|ANUGUL': ['Odisha', 'Angul'],
  'ARUNACHAL PRADESH|LEPARADA': ['Arunachal Pradesh', 'Lepa Rada'],
  'UTTARAKHAND|RUDRA PRAYAG': ['Uttarakhand', 'Rudraprayag'],
  'UTTARAKHAND|UDAM SINGH NAGAR': ['Uttarakhand', 'Udham Singh Nagar'],
  'UTTARAKHAND|UTTAR KASHI': ['Uttarakhand', 'Uttarkashi'],
  'WEST BENGAL|24 PARAGANAS SOUTH': ['West Bengal', 'South 24 Parganas'],
  'WEST BENGAL|24 PARAGANAS NORTH': ['West Bengal', 'North 24 Parganas'],
  'WEST BENGAL|COOCHBEHAR': ['West Bengal', 'Cooch Behar'],
  'WEST BENGAL|DINAJPUR DAKSHIN': ['West Bengal', 'Dakshin Dinajpur'],
  'WEST BENGAL|DINAJPUR UTTAR': ['West Bengal', 'Uttar Dinajpur'],
  'WEST BENGAL|MEDINIPUR EAST': ['West Bengal', 'Purba Medinipur'],
  'WEST BENGAL|MEDINIPUR WEST': ['West Bengal', 'Paschim Medinipur'],
  'ANDAMAN AND NICOBAR ISLANDS|SOUTH ANDAMANS': ['Andaman and Nicobar Islands', 'South Andaman'],
  'UTTAR PRADESH|SIDDHARTH NAGAR': ['Uttar Pradesh', 'Siddharthnagar'],
  'UTTAR PRADESH|SANT KABEER NAGAR': ['Uttar Pradesh', 'Sant Kabir Nagar'],
  'UTTAR PRADESH|KUSHI NAGAR': ['Uttar Pradesh', 'Kushinagar'],
  'SIKKIM|NORTH DISTRICT': ['Sikkim', 'Mangan'],
  'SIKKIM|EAST DISTRICT': ['Sikkim', 'Gangtok'],
  'SIKKIM|WEST DISTRICT': ['Sikkim', 'Gyalshing'],
  'SIKKIM|SOUTH DISTRICT': ['Sikkim', 'Namchi'],
  'LAKSHADWEEP|LAKSHADWEEP DISTRICT': ['Lakshadweep', 'Lakshadweep'],
};

const hk = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
};
const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : NaN;
};
const inIndia = (la: unknown, lo: unknown): la is number =>
  typeof la === 'number' && typeof lo === 'number' && la >= 6 && la <= 37.6 && lo >= 68 && lo <= 97.5;

/** "Gandhi Bhawan S.O (Cuttack)" -> "Gandhi Bhawan"; "BELHA" -> "Belha". */
export function cleanOfficeName(raw: string): string {
  let n = (raw || '').replace(/\s+/g, ' ').trim();
  n = n.replace(/\s*\([^)]*\)\s*$/, '');
  n = n.replace(/[\s.]+(B\.?\s?O|S\.?\s?O|H\.?\s?O|G\.?\s?P\.?\s?O|P\.?\s?O|MDG|NDSO|EDSO|EDBO|NDBO)\.?$/i, '');
  n = n.replace(/\s*\([^)]*\)\s*$/, '').replace(/[\s.,-]+$/, '').trim();
  if (n && n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_m, a, b) => a + b.toUpperCase());
  return n.replace(/[`\\$]/g, '').replace(/\|/g, ' ').replace(/[;,]/g, ' ').replace(/\s+/g, ' ').trim();
}

const rows: Raw[] = readFileSync(resolve(src), 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));

// --- district of every row -------------------------------------------------------------
const distKeys: string[] = [];
const distIndex = new Map<string, number>();
const distOf = (stateEn: string, distEn: string) => {
  const k = `${stateEn}|${distEn}`;
  let i = distIndex.get(k);
  if (i == null) {
    i = distKeys.length;
    distKeys.push(k);
    distIndex.set(k, i);
  }
  return i;
};
const officialHq = new Map<string, { lat: number; lon: number }>();
for (const [st, list] of Object.entries(OFFICIAL_INDIA_DISTRICTS_BY_STATE)) {
  for (const d of list) officialHq.set(`${st}|${d.en}`, { lat: d.lat, lon: d.lon });
}

interface Row {
  pin: string;
  name: string;
  type: string;
  dist: number | null;
  lat: number | null;
  lon: number | null;
}
const out: Row[] = [];
let unresolved = 0;
for (const r of rows) {
  const pin = String(r.Pincode || '').padStart(6, '0');
  if (!/^[1-9]\d{5}$/.test(pin)) continue;
  const name = cleanOfficeName(r.Name);
  if (!name) continue;
  let dist: number | null = null;
  if (r.State && r.District) {
    const alias = DISTRICT_ALIASES[`${r.State.toUpperCase()}|${r.District.toUpperCase()}`];
    if (alias) dist = distOf(alias[0], alias[1]);
    else {
      const res = resolveCanonicalDistrictAndState(r.District, r.State);
      if (res.district) dist = distOf(res.stateEn, res.district.en);
    }
  }
  if (dist == null) unresolved++;
  out.push({
    pin,
    name,
    type: (r.BranchType || 'BO').toUpperCase() === 'BO' ? 'b' : (r.BranchType || '').toUpperCase() === 'HO' ? 'h' : 's',
    dist,
    // Some rows have latitude and longitude swapped (e.g. 85.326, 25.632): swap them back.
    lat: inIndia(r.Latitude, r.Longitude) ? r.Latitude : inIndia(r.Longitude, r.Latitude) ? r.Longitude : null,
    lon: inIndia(r.Latitude, r.Longitude) ? (r.Longitude as number) : inIndia(r.Longitude, r.Latitude) ? (r.Latitude as number) : null,
  });
}

// Rows with no district take the district most used by the other offices of their PIN.
const pinDistVotes = new Map<string, Map<number, number>>();
for (const r of out) {
  if (r.dist == null) continue;
  const m = pinDistVotes.get(r.pin) || new Map();
  m.set(r.dist, (m.get(r.dist) || 0) + 1);
  pinDistVotes.set(r.pin, m);
}
for (const r of out) {
  if (r.dist != null) continue;
  const m = pinDistVotes.get(r.pin);
  if (m) r.dist = [...m.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

// --- coordinate cleaning --------------------------------------------------------------
const key4 = (la: number, lo: number) => `${la.toFixed(4)},${lo.toFixed(4)}`;
const shared = new Map<string, number>();
for (const r of out) if (r.lat != null) shared.set(key4(r.lat, r.lon!), (shared.get(key4(r.lat, r.lon!)) || 0) + 1);
// A point shared by 5+ offices is usually the head office's point copied to its branches:
// keep it for the head office (or the one sub office) only.
const sharers = new Map<string, Row[]>();
for (const r of out) if (r.lat != null && (shared.get(key4(r.lat, r.lon!)) || 0) >= 5) (sharers.get(key4(r.lat, r.lon!)) || sharers.set(key4(r.lat, r.lon!), []).get(key4(r.lat, r.lon!))!).push(r);
let droppedShared = 0;
for (const group of sharers.values()) {
  const heads = group.filter((r) => r.type === 'h');
  const subs = group.filter((r) => r.type === 's');
  const keep = heads.length === 1 ? heads[0] : heads.length === 0 && subs.length === 1 ? subs[0] : null;
  for (const r of group) {
    if (r === keep) continue;
    r.lat = r.lon = null;
    droppedShared++;
  }
}

const distCentre = new Map<number, { lat: number; lon: number; r90: number }>();
const byDist = new Map<number, Row[]>();
for (const r of out) if (r.dist != null) (byDist.get(r.dist) || byDist.set(r.dist, []).get(r.dist)!).push(r);
let droppedFar = 0;
for (const [d, list] of byDist) {
  const hq = officialHq.get(distKeys[d]);
  // Far from the district's official headquarters = in another district or state. The limit
  // follows the district's own size (3 × the median office distance, 45–150 km).
  if (hq) {
    const ds = list.filter((r) => r.lat != null).map((r) => hk(r.lat!, r.lon!, hq.lat, hq.lon));
    const lim = Math.min(150, Math.max(45, 3 * median(ds)));
    for (const r of list) {
      if (r.lat != null && hk(r.lat, r.lon!, hq.lat, hq.lon) > lim) {
        r.lat = r.lon = null;
        droppedFar++;
      }
    }
  }
  const good = list.filter((r) => r.lat != null);
  if (!good.length) {
    if (hq) distCentre.set(d, { lat: hq.lat, lon: hq.lon, r90: 0 });
    continue;
  }
  const c = { lat: median(good.map((r) => r.lat!)), lon: median(good.map((r) => r.lon!)) };
  const ds = good.map((r) => hk(r.lat!, r.lon!, c.lat, c.lon)).sort((a, b) => a - b);
  const r90 = ds[Math.floor(ds.length * 0.9)] || 0;
  const limit = Math.max(40, 1.6 * r90);
  for (const r of good) {
    if (hk(r.lat!, r.lon!, c.lat, c.lon) > limit) {
      r.lat = r.lon = null;
      droppedFar++;
    }
  }
  distCentre.set(d, { ...c, r90 });
}

// --- group by PIN ---------------------------------------------------------------------
const byPin = new Map<string, Row[]>();
for (const r of out) (byPin.get(r.pin) || byPin.set(r.pin, []).get(r.pin)!).push(r);
const typeRank = { h: 0, s: 1, b: 2 } as Record<string, number>;
const lines: string[] = [];
let exact = 0;
let pinApprox = 0;
let distApprox = 0;
for (const pin of [...byPin.keys()].sort()) {
  const list = byPin.get(pin)!.sort((a, b) => typeRank[a.type] - typeRank[b.type] || a.name.localeCompare(b.name));
  const votes = new Map<number, number>();
  for (const r of list) if (r.dist != null) votes.set(r.dist, (votes.get(r.dist) || 0) + 1);
  const pinDist = votes.size ? [...votes.entries()].sort((a, b) => b[1] - a[1])[0][0] : null;
  const good = list.filter((r) => r.lat != null);
  let base: { lat: number; lon: number } | null = null;
  // PIN centre: its delivery head / sub office when it has a good point, else the median.
  const head = good.find((r) => r.type !== 'b');
  if (head) base = { lat: head.lat!, lon: head.lon! };
  else if (good.length) base = { lat: median(good.map((r) => r.lat!)), lon: median(good.map((r) => r.lon!)) };
  let baseFlag = 'p';
  if (!base && pinDist != null && distCentre.has(pinDist)) {
    base = distCentre.get(pinDist)!;
    baseFlag = 'd';
  }
  if (!base) continue;
  const bLat = Math.round(base.lat * 1e4);
  const bLon = Math.round(base.lon * 1e4);
  const offices = list.map((r) => {
    const sameDist = r.dist == null || r.dist === pinDist ? '' : `@${r.dist}`;
    if (r.lat == null) {
      if (baseFlag === 'd') distApprox++;
      else pinApprox++;
      return `${r.name}${sameDist}~${r.type}${baseFlag}`;
    }
    exact++;
    return `${r.name}${sameDist}~${r.type}${Math.round(r.lat * 1e4) - bLat},${Math.round(r.lon! * 1e4) - bLon}`;
  });
  lines.push(`${pin}|${pinDist ?? ''}|${bLat}|${bLon}|${baseFlag === 'd' ? 'd' : ''}|${offices.join(';')}`);
}

const meta = {
  source: 'India Post, All India Pincode Directory (data.gov.in, GODL-India), via indiapins 1.1.0',
  dataDate: '2026-02-21',
  rows: rows.length,
  pins: lines.length,
  offices: exact + pinApprox + distApprox,
  officesWithOwnPoint: exact,
  officesAtPinCentre: pinApprox,
  officesAtDistrictCentre: distApprox,
  droppedSharedPoints: droppedShared,
  droppedFarPoints: droppedFar,
  rowsWithoutDistrict: unresolved,
};
const file = `/* eslint-disable */
/**
 * AUTO-GENERATED by scripts/build_india_post_offices.ts — do not edit by hand.
 * Source: ${meta.source}, data of ${meta.dataDate}.
 * Every Indian post office (head, sub and branch office) with its PIN, district and
 * coordinates after cleaning. Line: pin|districtIdx|baseLat*1e4|baseLon*1e4|d?|offices
 * office = name[@districtIdx]~type(h/s/b) + (dLat,dLon in 1e-4 deg from the base | p = PIN
 * centre | d = district centre).
 */
export const POST_OFFICE_META = ${JSON.stringify(meta, null, 2)} as const;

export const POST_OFFICE_DISTRICTS: readonly string[] = ${JSON.stringify(distKeys)};

export const POST_OFFICE_DATA: string = \`${lines.join('\n')}\`;
`;
writeFileSync(resolve(__dirname, '../src/core/geo/indiaPostOffices.ts'), file);
console.log(JSON.stringify(meta, null, 2), 'bytes', file.length);
