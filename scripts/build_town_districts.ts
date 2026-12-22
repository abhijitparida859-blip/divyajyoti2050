/**
 * Gives every GeoNames town its district and state: src/core/geo/townDistricts.ts.
 *
 * GeoNames names only a state for a town, and for some border towns the wrong one (Umarkot, Odisha was listed under
 * Chhattisgarh). The district comes from, in this order:
 *  1. a headquarters town takes its own district;
 *  2. a head / sub post office of the same name within 7 km (India Post files each office under its district);
 *  3. the post offices around the town that lie in the town's state, near ones counting more (the offices across a
 *     border do not count: Taoru, Haryana is nearer to Rajasthan's offices than to its own).
 *
 * Run after the post-office data changes:  npx vite-node scripts/build_town_districts.ts
 * Prints the towns whose state differs from GeoNames, to be looked at.
 */
import { writeFileSync } from 'node:fs';
import { GEO_INDIA_CITIES, GEO_STATES } from '../src/core/geo/indiaOfflineCatalog';
import { DISTRICT_HEADQUARTERS } from '../src/core/geo/districtHeadquarters';
import { districtNearness, getOfficialDistrictsForState } from '../src/core/geo/indiaOfficialDistricts';
import { haversineKm, loadPostOfficeIndex, placeKey, voteDistrict, type PostOffice } from '../src/core/geo/postOffices';

/** Looked at one by one (22 Dec 2026): towns GeoNames puts in the wrong state, and three without offices near. */
const BY_HAND: Record<string, string> = {
  'Jaitpur|Haryana': 'Delhi|South East Delhi',
  'Jiwanpur|Uttar Pradesh': 'Delhi|North East Delhi',
  'Madayi|Puducherry': 'Kerala|Kannur',
  'Kunnimangalam|Puducherry': 'Kerala|Kannur',
  'Kotaparh|Chhattisgarh': 'Odisha|Koraput',
  'Paparhahandi|Chhattisgarh': 'Odisha|Nabarangpur',
  'Raighar|Chhattisgarh': 'Odisha|Nabarangpur',
  'Kamatgi|Maharashtra': 'Karnataka|Bagalkot',
  'Muri|West Bengal': 'Jharkhand|Ranchi',
  'Rangapahar|Assam': 'Nagaland|Dimapur',
  'Konta|Telangana': 'Chhattisgarh|Sukma',
  'Banbasa|Uttar Pradesh': 'Uttarakhand|Champawat',
  'Boh|Punjab': 'Haryana|Ambala',
  'Padam|Ladakh': 'Ladakh|Kargil',
  'Minicoy|Lakshadweep': 'Lakshadweep|Lakshadweep',
  'Campbell Bay|Andaman and Nicobar Islands': 'Andaman and Nicobar Islands|Nicobar',
};

const { offices } = await loadPostOfficeIndex();
const cell = (lat: number, lon: number) => Math.floor(lat * 5) * 4000 + Math.floor(lon * 5);
const grid = new Map<number, PostOffice[]>();
for (const o of offices) {
  if (o.precision !== 'exact' || !o.districtEn) continue;
  const c = cell(o.lat, o.lon);
  (grid.get(c) || grid.set(c, []).get(c)!).push(o);
}
const hqs = Object.entries(DISTRICT_HEADQUARTERS).map(([key, [town, lat, lon]]) => ({ key, town, lat, lon }));

const nearestInState = (stateEn: string, lat: number, lon: number) => {
  const all = [...getOfficialDistrictsForState(stateEn)].sort((a, b) => districtNearness(a, lat, lon) - districtNearness(b, lat, lon));
  return all.length ? { stateEn, districtEn: all[0].en } : null;
};

const list: string[] = [];
const index = new Map<string, number>();
const idOf = (key: string) => {
  let i = index.get(key);
  if (i == null) {
    i = list.length;
    list.push(key);
    index.set(key, i);
  }
  return i;
};

const out: string[] = [];
const changed: string[] = [];
let byHq = 0;
let byName = 0;
let byVote = 0;
let unknown = 0;
for (const line of GEO_INDIA_CITIES.split('\n')) {
  if (!line) continue;
  const p = line.split('|');
  if (p.length < 5) continue;
  const [name, st] = p;
  const lat = +p[2];
  const lon = +p[3];
  const geoState = GEO_STATES[+st];
  const near: { office: PostOffice; distanceKm: number }[] = [];
  const cy = Math.floor(lat * 5);
  const cx = Math.floor(lon * 5);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      for (const o of grid.get((cy + dy) * 4000 + cx + dx) || []) near.push({ office: o, distanceKm: haversineKm(lat, lon, o.lat, o.lon) });
  near.sort((a, b) => a.distanceKm - b.distanceKm);
  let key = BY_HAND[`${name}|${geoState}`] || '';
  let how = 'hand';
  if (!key) {
    const hq = hqs.find((h) => h.town === name && haversineKm(lat, lon, h.lat, h.lon) < 3);
    if (hq) {
      key = hq.key;
      how = 'hq';
      byHq++;
    }
  }
  if (!key) {
    const k = placeKey(name);
    const own = near.find((n) => n.distanceKm <= 7 && n.office.type !== 'b' && placeKey(n.office.name) === k);
    if (own) {
      key = `${own.office.stateEn}|${own.office.districtEn}`;
      how = 'name';
      byName++;
    }
  }
  if (!key) {
    const v = voteDistrict(near.filter((n) => n.office.stateEn === geoState)) || nearestInState(geoState, lat, lon);
    if (v) {
      key = `${v.stateEn}|${v.districtEn}`;
      how = 'vote';
      byVote++;
    }
  }
  if (!key) {
    unknown++;
    out.push('');
    changed.push(`?? ${name} (${geoState}) ${lat},${lon}`);
    continue;
  }
  out.push(idOf(key).toString(36));
  if (!key.startsWith(`${geoState}|`)) {
    const n = near.slice(0, 12);
    const inGeo = n.filter((x) => x.office.stateEn === geoState).length;
    changed.push(`${name} ${p[4]}: ${geoState} -> ${key} [${how}] ${lat},${lon} near ${inGeo}/${n.length} in ${geoState}; ${n.slice(0, 2).map((x) => `${x.office.name} ${x.distanceKm.toFixed(1)}`).join(', ')}`);
  }
}
console.log(JSON.stringify({ towns: out.length, byHq, byName, byVote, unknown, changed: changed.length }));
console.log(changed.join('\n'));
writeFileSync(
  'src/core/geo/townDistricts.ts',
  `/* eslint-disable */
/**
 * AUTO-GENERATED by scripts/build_town_districts.ts — do not edit by hand.
 * District of every town of GEO_INDIA_CITIES, in the same order: index (base 36) into TOWN_DISTRICT_KEYS, empty = unknown.
 */
export const TOWN_DISTRICT_KEYS: readonly string[] = ${JSON.stringify(list)};
export const TOWN_DISTRICTS = ${JSON.stringify(out.join(','))};
`
);
