/**
 * Second cleaning of src/core/geo/indiaPostOffices.ts (22 Dec 2026).
 *
 * scripts/build_india_post_offices.ts drops points far from their own district, but a point with
 * one wrong digit (Nuh at 76.00°E instead of 77.00°E, Kishtwar at 32.59°N instead of 33.31°N)
 * can still lie inside that wide limit. This pass asks the neighbours:
 *  1. An office stands among offices of its own district. When almost none of the nearest other
 *     offices belong to its district (and its PIN's other offices are elsewhere) its point is wrong.
 *  2. An office stands near the other offices of its PIN. When it is far from all of them the
 *     point is wrong; when instead the point fits its district and the PIN does not (one wrong
 *     digit in the PIN), the row is left out: it would show a village under a strange PIN.
 *  3. A PIN whose district is missing takes the district of the offices around it.
 *  4. A head / sub office named after a town (GeoNames, a second source) stands in that town; when
 *     the two disagree by more than 8 km the PIN's other offices decide.
 *  5. A branch office far outside the reach of its PIN (30 to 90 km, by district) loses its point.
 *  6. A head / sub office far from a close group of its own branches loses its point.
 *  7. PIN_DISTRICT names the PINs the source files under a wrong district (all of Bastar under
 *     Raipur, Agartala under Telangana): each was looked at by hand against GeoNames and the PINs
 *     round it. WRONG_POINTS, PIN_TOWN and PIN_AT are the few PINs whose points were seen to be
 *     wrong when every PIN far from its district's towns was looked at by hand.
 *  8. A head / sub office still without a point takes the town of its name from GeoNames' full list,
 *     when only one place fits (scripts/build_head_office_towns.ts, data/headOfficeTowns.ts).
 * An office that loses its point goes to its PIN's centre (flag p), as before. A PIN left without
 * any point takes the GeoNames town of the same name; else the middle of the PINs next to it in
 * number (same first four digits, same district); else GeoNames' point of that PIN when the offices
 * around it belong to the same district; else the middle of its district (the last three: flag d).
 *
 * Run:  npx vite-node scripts/clean_india_post_offices.ts            (report only)
 *       npx vite-node scripts/clean_india_post_offices.ts -- --write (writes the file)
 * It reads and writes the generated file; a second run finds only a few more (run twice here).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { POST_OFFICE_DATA, POST_OFFICE_DISTRICTS } from '../src/core/geo/indiaPostOffices';
import { buildPostOfficeIndex, editDistance, haversineKm, placeKey } from '../src/core/geo/postOffices';
import { GEO_INDIA_CITIES, GEO_INDIA_PINS, GEO_STATES } from '../src/core/geo/indiaOfflineCatalog';
import { ALL_OFFICIAL_DISTRICTS_FLAT } from '../src/core/geo/indiaOfficialDistricts';
import { HEAD_OFFICE_TOWNS } from './data/headOfficeTowns';

const write = process.argv.includes('--write');
const FILE = resolve(__dirname, '../src/core/geo/indiaPostOffices.ts');

interface Row {
  pin: string;
  name: string;
  type: 'h' | 's' | 'b';
  dist: string;
  lat: number;
  lon: number;
  has: boolean;
  drop?: boolean;
}
const start = buildPostOfficeIndex(POST_OFFICE_DATA, POST_OFFICE_DISTRICTS);
const rows: Row[] = start.offices.map((o) => ({
  pin: o.pin,
  // "Barhi S.O Gorakhpur", "Morbi MDG" are the post's own way of writing: keep the place.
  name: o.name.replace(/\s*(?:\bS\.?O|(?<=[a-z])S\.O|\bH\.?O|\bMDG|(?<=\s)So(?=\s+[A-Z]))\b\.?(?:\s+.*)?$/, '').trim() || o.name,
  type: o.type,
  dist: o.districtEn ? `${o.stateEn}|${o.districtEn}` : '',
  lat: o.lat,
  lon: o.lon,
  has: o.precision === 'exact',
}));
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

const cell = (la: number, lo: number) => Math.floor(la * 10) * 4000 + Math.floor(lo * 10);
let grid = new Map<number, Row[]>();
const regrid = () => {
  grid = new Map();
  for (const r of rows) {
    if (!r.has || r.drop) continue;
    const c = cell(r.lat, r.lon);
    const g = grid.get(c);
    if (g) g.push(r);
    else grid.set(c, [r]);
  }
};
/** The k nearest offices at other points, nearest first (within about 55 km). */
const near = (la: number, lo: number, k: number, self?: Row): { r: Row; km: number }[] => {
  for (const reach of [1, 2, 5]) {
    const found: { r: Row; km: number }[] = [];
    const cy = Math.floor(la * 10);
    const cx = Math.floor(lo * 10);
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++)
        for (const r of grid.get((cy + dy) * 4000 + cx + dx) || []) {
          if (r === self || (self && r.lat === self.lat && r.lon === self.lon)) continue;
          found.push({ r, km: haversineKm(la, lo, r.lat, r.lon) });
        }
    const sure = found.filter((f) => f.km <= reach * 9.5);
    if (sure.length >= k || reach === 5) return found.sort((a, b) => a.km - b.km).slice(0, k);
  }
  return [];
};

const byPin = new Map<string, Row[]>();
for (const r of rows) (byPin.get(r.pin) || byPin.set(r.pin, []).get(r.pin)!).push(r);

// 7. PINs the source files under a wrong district.
const PIN_DISTRICT: Record<string, string> = {
  'Chhattisgarh|Bastar': '494001 494010 494221 494222 494223',
  'Chhattisgarh|Sukma': '494111 494114 494115',
  'Chhattisgarh|Kondagaon': '494331 494347',
  'Chhattisgarh|Kanker': '494332 494333 494334 494335 494336 494337 494670',
  'Chhattisgarh|Bijapur': '494444 494446 494447 494448',
  'Tripura|West Tripura': '799001',
  'Uttar Pradesh|Bijnor': '246761',
  'Uttar Pradesh|Ayodhya': '224172',
  'Uttar Pradesh|Ghaziabad': '201022',
  'Uttar Pradesh|Hathras': '204217',
  'Telangana|Adilabad': '504346',
  'Rajasthan|Bikaner': '334002',
  'Gujarat|Mehsana': '384316',
  'Assam|Kamrup': '781131',
  'Arunachal Pradesh|Changlang': '792124',
  'Tamil Nadu|Ariyalur': '612906',
  'Bihar|Nalanda': '801302',
  'Bihar|Arwal': '804409',
  'Jharkhand|Khunti': '835216',
  'Manipur|Pherzawl': '795121',
  'Nagaland|Kiphire': '798617',
  'Nagaland|Noklak': '798626',
  'Mizoram|Lunglei': '796701',
  'Mizoram|Lawngtlai': '796770',
  'Meghalaya|West Khasi Hills': '793119',
  'Arunachal Pradesh|Siang': '791004',
  'Arunachal Pradesh|Lower Dibang Valley': '792110',
};
const refiled = new Set<string>();
for (const [d, pins] of Object.entries(PIN_DISTRICT))
  for (const pin of pins.split(' ')) for (const r of byPin.get(pin) || []) if (r.dist !== d) {
    // A point the source gave while it was filed elsewhere was only kept because it fitted there.
    if (r.dist.split('|')[0] !== d.split('|')[0] || /Bastar|Sukma|Bijapur/.test(d)) r.has = false;
    r.dist = d;
    refiled.add(pin);
  }
console.log('PINs filed under their real district', refiled.size);
const seats = new Map<string, { lat: number; lon: number }[]>(
  ALL_OFFICIAL_DISTRICTS_FLAT.map((d) => [`${d.stateEn}|${d.en}`, [{ lat: d.lat, lon: d.lon }, ...(d.midLat && d.midLon ? [{ lat: d.midLat, lon: d.midLon }] : [])]])
);
const fromSeat = (d: string, p: { lat: number; lon: number }) => Math.min(...(seats.get(d) || []).map((s) => haversineKm(s.lat, s.lon, p.lat, p.lon)), 9999);
/** PINs whose offices all stand on another town's point, or have none: the town itself (GeoNames / Wikipedia). */
const PIN_AT: Record<string, { lat: number; lon: number }> = {
  '522001': { lat: 16.3008, lon: 80.4428 }, // Guntur
  '682559': { lat: 8.2833, lon: 73.05 }, // Minicoy
  '744302': { lat: 7.0083, lon: 93.8942 }, // Campbell Bay
  '518101': { lat: 16.0741, lon: 78.8686 }, // Srisailam
  '518102': { lat: 16.0741, lon: 78.8686 }, // Srisailam dam, east side
  '246445': { lat: 30.7352, lon: 79.0669 }, // Kedarnath
  '485334': { lat: 25.174, lon: 80.8655 }, // Chitrakoot (Satna)
  '450554': { lat: 22.2456, lon: 76.151 }, // Omkareshwar
  '518222': { lat: 15.3952, lon: 77.8715 }, // Dhone
  '581325': { lat: 15.2667, lon: 74.6167 }, // Dandeli
  '782460': { lat: 25.8434, lon: 93.4312 }, // Diphu
  '782462': { lat: 25.8434, lon: 93.4312 }, // Diphu
};
/** One wrong digit, a rounded guess or a neighbour town's point: these PINs keep no point of their own. */
const WRONG_POINTS = `733158 813202 813109 813105 813205 813222 853205 272199 272162 205268 205303 205264 205263 205119 205261
  222127 222128 222129 222131 222132 222144 222146 222149 222105 222136 852109 852110 852111 852125 852215 852218 852221 854338 854339
  815311 825320 825106 829111 829132 524323 517401 847304 632504 233301 712602 712501 848129 851131 792131 792101 792102 792104 792105
  793151 744112 744206 721644 721172 721159 263660 263663 263664 263680 125113 124112 123021 678687 581365 804404 804407 843117 843104
  431212 734217 734218 182206 192121 854115 515611 244712 764044 764046 791004 791123 794112 185102 185121 391530 391210 481666 522259
  700096 700093 700062 700046 700073 700010 700009 700054 700015 700091 700064 700048 700089 700059 700145 700134 700147 700154 700146
  700143 700142 700105 600051 600028 600057 500018 682026 800030 452012 781020 783124 783122 787110 784178 788701 785014 787034 784153
  815302 814143 721653 271881 843103 843118 743345 431207 272127 461116 847423 416707 522102 689507 231224 231218
  422007 641046 641039
  230201 230202 230301 230302 229208 229209 229211 384221 384229 384225 384230 384241 415403 416313`.split(/\s+/);
for (const pin of [...Object.keys(PIN_AT), ...WRONG_POINTS]) for (const r of byPin.get(pin) || []) r.has = false;
for (const r of byPin.get('246445') || []) if (/^Kedarnath/.test(r.name)) r.name = 'Kedarnath'; // "Kedarnath Seasional"
/** Head / sub offices whose own point is off while their branches are right. */
const HEAD_AT: Record<string, { lat: number; lon: number }> = {
  '759022': { lat: 20.6167, lon: 85.2 }, // Hindol
  '764036': { lat: 18.7083, lon: 82.8583 }, // Semiliguda
  '737139': { lat: 27.3067, lon: 88.364 }, // Ravangla
  '754132': { lat: 20.3514, lon: 86.1507 }, // Raghunathpur (Jagatsinghpur): its railway station, Wikipedia; no own point in the source
};
for (const [pin, at] of Object.entries(HEAD_AT)) for (const r of byPin.get(pin) || []) if (r.type !== 'b') Object.assign(r, at, { has: true });
/** Head offices named after a town (GeoNames) far from it, with branches that share the mistake. */
const PIN_TOWN: Record<string, string> = {
  '712601': 'Arambagh', '733202': 'Islampur', '816107': 'Pakur', '788819': 'Haflong', '734301': 'Kalimpong', '136034': 'Chika',
  '532312': 'Ichchapuram', '848210': 'Rosera', '274502': 'Lar', '205264': 'Karhal', '230204': 'Kunda', '851112': 'Barauni', '244712': 'Jaspur',
};
for (const l of GEO_INDIA_CITIES.split('\n')) {
  const p = l.split('|');
  for (const [pin, name] of Object.entries(PIN_TOWN)) {
    const list = byPin.get(pin);
    if (p[0] !== name || !list || GEO_STATES[+p[1]] !== list[0].dist.split('|')[0]) continue;
    const at = { lat: +p[2], lon: +p[3] };
    if (fromSeat(list[0].dist, at) > 75) continue;
    for (const r of list) if (r.has && haversineKm(r.lat, r.lon, at.lat, at.lon) > 30) r.has = false;
    const own = list.find((r) => r.type !== 'b') || list[0];
    Object.assign(own, at, { has: true });
    console.log(pin, own.name, 'stands in', name, at.lat, at.lon);
  }
}

// 3. Districts missing in the source: the offices around the point say which one it is.
regrid();
const named: string[] = [];
let stillNone = 0;
for (const [pin, list] of byPin) {
  if (list.some((r) => r.dist)) continue;
  const votes = new Map<string, number>();
  for (const r of list) if (r.has) for (const n of near(r.lat, r.lon, 9, r)) if (n.r.dist) votes.set(n.r.dist, (votes.get(n.r.dist) || 0) + 1 / (1 + n.km));
  // The PIN's first three digits are one sorting district: only its own districts can win.
  const family = new Set<string>();
  for (const r of rows) if (r.dist && r.pin.slice(0, 3) === pin.slice(0, 3)) family.add(r.dist);
  const best = [...votes.entries()].filter(([d]) => family.has(d)).sort((a, b) => b[1] - a[1])[0];
  if (!best) {
    stillNone += list.length;
    named.push(`${pin} ${list[0].name} ${list[0].lat},${list[0].lon} -> ? (${[...family].slice(0, 4).join(', ')})`);
    continue;
  }
  named.push(`${pin} ${list[0].name} -> ${best[0]}`);
  for (const r of list) r.dist = best[0];
}

const lost: string[] = [];
const left: string[] = [];
const lose = (r: Row, why: string) => {
  r.has = false;
  lost.push(`${why} | ${r.pin} ${r.name} ${r.type} ${r.dist} ${r.lat},${r.lon}`);
};
for (let round = 1; round <= 3; round++) {
  regrid();
  const before = lost.length + left.length;
  const doubt: { r: Row; why: string; drop: boolean }[] = [];
  for (const [, list] of byPin) {
    const mates = list.filter((r) => r.has && !r.drop);
    if (!mates.length) continue;
    const mla = median(mates.map((r) => r.lat));
    const mlo = median(mates.map((r) => r.lon));
    const ds = mates.map((r) => haversineKm(r.lat, r.lon, mla, mlo));
    const spread = median(ds);
    mates.forEach((r, i) => {
      const n = near(r.lat, r.lon, 12, r);
      if (n.length < 4) return;
      const own = n.filter((x) => x.r.dist === r.dist).length;
      const samePin = n.filter((x) => x.r.pin === r.pin).length;
      const family = n.filter((x) => x.r.pin.slice(0, 3) === r.pin.slice(0, 3)).length;
      const farFromMates = mates.length >= 3 && ds[i] > Math.max(12, 3 * spread);
      const veryFar = mates.length >= 3 && ds[i] > Math.max(25, 5 * spread);
      if (own === 0 && samePin === 0 && family <= 1) doubt.push({ r, why: `strange district (${n[0].r.dist})`, drop: false });
      else if (own <= 1 && samePin === 0 && farFromMates) doubt.push({ r, why: 'other district and far from its PIN', drop: false });
      else if (veryFar && samePin === 0) {
        const pinWrong = own >= 6 && family === 0 && mates.length >= 3 && r.type === 'b';
        doubt.push({ r, why: pinWrong ? 'PIN has a wrong digit' : `${Math.round(ds[i])} km from its PIN (spread ${Math.round(spread)})`, drop: pinWrong });
      }
    });
  }
  for (const d of doubt) {
    if (d.drop) {
      d.r.drop = true;
      left.push(`${d.why} | ${d.r.pin} ${d.r.name} ${d.r.dist} ${d.r.lat},${d.r.lon}`);
    } else lose(d.r, d.why);
  }
  console.log('round', round, 'lost', lost.length, 'left out', left.length);
  if (lost.length + left.length === before) break;
}

// GeoNames (CC BY 4.0) towns and PIN points: a second, independent source.
const towns = new Map<string, { lat: number; lon: number; name: string }[]>();
for (const l of GEO_INDIA_CITIES.split('\n')) {
  const p = l.split('|');
  if (p.length < 5) continue;
  const k = `${GEO_STATES[+p[1]]}|${placeKey(p[0])}`;
  (towns.get(k) || towns.set(k, []).get(k)!).push({ lat: +p[2], lon: +p[3], name: p[0] });
}
const geoPin = new Map<string, { lat: number; lon: number }>();
for (const l of GEO_INDIA_PINS.split('\n')) {
  const p = l.split('|');
  if (p.length >= 6) geoPin.set(p[0], { lat: +p[4], lon: +p[5] });
}
const fits = (p: { lat: number; lon: number } | undefined, d: string) => !!p && near(p.lat, p.lon, 12).filter((n) => n.km < 40 && n.r.dist === d).length >= 4;

/** Head offices whose town GeoNames spells differently or whose branches share the same wrong point (looked at one by one). */
const SURE_TOWNS: Record<string, string> = {
  '185101 Poonch': 'Punch',
  '782486 Hamren': 'Hamren',
  '493332 Baloda Bazar': 'Baloda Bazar',
  '764045 Malkangiri': 'Malakanagiri',
  '794102 Baghmara': 'Baghamara',
  '794111 Williamnagar': 'Williamnagar',
  '494669 Bhanupratappur': 'Bhanupratappur',
  '422206 Ojhar': 'Ozar',
  '845428 Pakari Dayal': 'Pakridayal',
};
const letters = (v: string) => v.toLowerCase().replace(/ s\.?o\b.*$/, '').replace(/[^a-z]/g, '');
/** The one GeoNames town that carries this office's name in its state and stands in its district. */
const townOf = (r: Row) => {
  if (!r.dist) return null;
  const sure = SURE_TOWNS[`${r.pin} ${r.name}`];
  if (sure) return (towns.get(`${r.dist.split('|')[0]}|${placeKey(sure)}`) || []).find((p) => p.name === sure) || null;
  const own = letters(r.name);
  if (own.length < 4) return null;
  const list = (towns.get(`${r.dist.split('|')[0]}|${placeKey(r.name.replace(/ S\.?O\b.*$/i, ''))}`) || []).filter((p) => {
    const other = letters(p.name);
    const max = Math.max(1, Math.floor(own.length * 0.2));
    return editDistance(own, other, max) <= max && fits(p, r.dist);
  });
  return list.length === 1 ? list[0] : null;
};
let toTown = 0;
let farBranch = 0;
const townNotes: string[] = [];
const checkAgainstTowns = () => {
  regrid();
  // 4. A head / sub office named after a town stands in that town. The other offices of the PIN
  //    decide when the two sources disagree.
  const anchored = new Map<string, { lat: number; lon: number }>();
  for (const [pin, list] of byPin) {
    const branches = list.filter((r) => r.type === 'b' && r.has && !r.drop);
    const mid = branches.length ? { lat: median(branches.map((r) => r.lat)), lon: median(branches.map((r) => r.lon)) } : null;
    for (const r of list) {
      if (r.type === 'b' || r.drop) continue;
      const t = townOf(r);
      if (!t) continue;
      const km = r.has ? haversineKm(t.lat, t.lon, r.lat, r.lon) : Infinity;
      if (km <= 8) {
        anchored.set(pin, { lat: r.lat, lon: r.lon });
        continue;
      }
      if (mid && branches.length >= 2 && !SURE_TOWNS[`${pin} ${r.name}`]) {
        const toTownKm = haversineKm(mid.lat, mid.lon, t.lat, t.lon);
        const toPost = r.has ? haversineKm(mid.lat, mid.lon, r.lat, r.lon) : Infinity;
        if (toPost < toTownKm || toTownKm > 45) continue;
      }
      if (r.has) townNotes.push(`${km.toFixed(0)} km ${pin} ${r.name} ${r.dist} ${r.lat},${r.lon} -> town ${t.name} ${t.lat},${t.lon}`);
      r.lat = t.lat;
      r.lon = t.lon;
      r.has = true;
      anchored.set(pin, t);
      toTown++;
    }
  }
  // 5. Branch offices far outside their PIN's area (the usual reach of a PIN in that district).
  const reach = new Map<string, number[]>();
  for (const [, list] of byPin) {
    const g = list.filter((r) => r.has && !r.drop);
    if (g.length < 3) continue;
    const c = { lat: median(g.map((r) => r.lat)), lon: median(g.map((r) => r.lon)) };
    for (const r of g) (reach.get(r.dist) || reach.set(r.dist, []).get(r.dist)!).push(haversineKm(r.lat, r.lon, c.lat, c.lon));
  }
  const limitOf = (d: string) => {
    const v = reach.get(d);
    return Math.max(30, Math.min(90, 3.5 * (v ? median(v) : 8)));
  };
  for (const [pin, list] of byPin) {
    const g = list.filter((r) => r.has && !r.drop);
    if (g.length < 2) continue;
    const c = anchored.get(pin) || (g.length >= 3 ? { lat: median(g.map((r) => r.lat)), lon: median(g.map((r) => r.lon)) } : null);
    if (!c) continue;
    for (const r of g) {
      const km = haversineKm(r.lat, r.lon, c.lat, c.lon);
      if (km <= limitOf(r.dist)) continue;
      farBranch++;
      lose(r, `${Math.round(km)} km from its PIN's town`);
    }
  }
};
checkAgainstTowns();

// 6. Head / sub offices far from their own branches.
const townNear = (r: Row) => {
  const k = placeKey(r.name);
  return (towns.get(`${r.dist.split('|')[0]}|${k}`) || []).some((p) => haversineKm(p.lat, p.lon, r.lat, r.lon) < 8);
};
let headOff = 0;
regrid();
for (const [, list] of byPin) {
  const branches = list.filter((r) => r.type === 'b' && r.has && !r.drop);
  if (new Set(branches.map((r) => `${r.lat},${r.lon}`)).size >= 3) {
    const mid = { lat: median(branches.map((r) => r.lat)), lon: median(branches.map((r) => r.lon)) };
    const spread = median(branches.map((r) => haversineKm(r.lat, r.lon, mid.lat, mid.lon)));
    for (const h of list) {
      if (h.type === 'b' || !h.has || h.drop || HEAD_AT[h.pin] || townNear(h)) continue;
      const nearest = Math.min(...branches.map((r) => haversineKm(r.lat, r.lon, h.lat, h.lon)));
      const km = haversineKm(h.lat, h.lon, mid.lat, mid.lon);
      if (spread <= 12 && km > 12 && nearest > Math.max(8, 1.5 * spread)) {
        headOff++;
        lose(h, `${Math.round(km)} km from its own ${branches.length} branches`);
      }
    }
  }
}
console.log('head offices off their branches', headOff);

// 8. Head / sub offices still without a point: their town from GeoNames' full list (build_head_office_towns.ts).
let fromTowns = 0;
for (const l of HEAD_OFFICE_TOWNS.split('\n')) {
  const [pin, name, lat, lon] = l.split('|');
  if (PIN_AT[pin]) continue;
  for (const r of byPin.get(pin) || []) if (r.type !== 'b' && !r.has && !r.drop && r.name === name) {
    Object.assign(r, { lat: +lat, lon: +lon, has: true });
    fromTowns++;
  }
}
console.log('head offices placed in their GeoNames town', fromTowns);

// --- write back -----------------------------------------------------------------------
const distIdx = new Map(POST_OFFICE_DISTRICTS.map((d, i) => [d, i]));
const centreOf = new Map<string, { lat: number; lon: number }>();
{
  const m = new Map<string, Row[]>();
  for (const r of rows) if (r.has && !r.drop && r.dist) (m.get(r.dist) || m.set(r.dist, []).get(r.dist)!).push(r);
  for (const [d, l] of m) centreOf.set(d, { lat: median(l.map((r) => r.lat)), lon: median(l.map((r) => r.lon)) });
}
let fromGeo = 0;
let fromGroup = 0;
/** Middle of the PINs with the same first digits and district that do have a point. */
const groupOf = (pin: string, d: string, digits: number, wide: number) => {
  const pts: { lat: number; lon: number }[] = [];
  for (const [p, l] of byPin) {
    if (p === pin || p.slice(0, digits) !== pin.slice(0, digits)) continue;
    const g = l.find((r) => r.has && !r.drop && r.type !== 'b' && r.dist === d) || l.find((r) => r.has && !r.drop && r.dist === d);
    if (g) pts.push(g);
  }
  if (pts.length < 3) return null;
  const m = { lat: median(pts.map((r) => r.lat)), lon: median(pts.map((r) => r.lon)) };
  return median(pts.map((r) => haversineKm(r.lat, r.lon, m.lat, m.lon))) <= wide ? m : null;
};
let exact = 0;
let atPin = 0;
let atDistrict = 0;
let movedCentres = 0;
const lines: string[] = [];
const moved: string[] = [];
for (const [pin, all] of byPin) {
  const list = all.filter((r) => !r.drop);
  if (!list.length) continue;
  const votes = new Map<string, number>();
  for (const r of list) if (r.dist) votes.set(r.dist, (votes.get(r.dist) || 0) + 1);
  const pinDist = [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const good = list.filter((r) => r.has);
  const old = start.pinCentres.get(pin)!;
  const head = good.find((r) => r.type !== 'b');
  let base = head
    ? { lat: head.lat, lon: head.lon }
    : good.length
    ? { lat: median(good.map((r) => r.lat)), lon: median(good.map((r) => r.lon)) }
    : null;
  let flag = '';
  if (!base && PIN_AT[pin]) base = PIN_AT[pin];
  if (!base && pinDist) {
    const st = pinDist.split('|')[0];
    const heads = list.filter((r) => r.type !== 'b');
    for (const r of heads.length ? heads : list.slice(0, 1)) {
      const own = letters(r.name);
      if (own.length < 4) continue;
      const all = (towns.get(`${st}|${placeKey(r.name)}`) || []).filter((p) => {
        const max = Math.floor(own.length * 0.2);
        return editDistance(own, letters(p.name), max) <= max;
      });
      const fitting = all.filter((p) => fits(p, pinDist));
      const t = fitting.length ? fitting : all.filter((p) => fromSeat(pinDist, p) < 60);
      if (t.length === 1) {
        base = t[0];
        break;
      }
    }
    if (base) fromGeo++;
    else {
      base = groupOf(pin, pinDist, 4, 20) || (fits(geoPin.get(pin), pinDist) ? geoPin.get(pin)! : null);
      if (base) {
        flag = 'd';
        fromGroup++;
      }
    }
  }
  if (!base) {
    flag = 'd';
    base = old.districtOnly && !refiled.has(pin) ? { lat: old.lat, lon: old.lon } : centreOf.get(pinDist) || seats.get(pinDist)?.[0] || { lat: old.lat, lon: old.lon };
  }
  const bLat = Math.round(base.lat * 1e4);
  const bLon = Math.round(base.lon * 1e4);
  const km = haversineKm(old.lat, old.lon, bLat / 1e4, bLon / 1e4);
  if (km > 5) {
    movedCentres++;
    moved.push(`${km.toFixed(0)} km ${pin} ${old.mainOffice} ${pinDist} ${old.lat},${old.lon} -> ${bLat / 1e4},${bLon / 1e4} ${flag}`);
  }
  const offices = list.map((r) => {
    const at = r.dist === pinDist || !r.dist ? '' : `@${distIdx.get(r.dist)}`;
    if (!r.has) {
      if (flag) atDistrict++;
      else atPin++;
      return `${r.name}${at}~${r.type}${flag || 'p'}`;
    }
    exact++;
    return `${r.name}${at}~${r.type}${Math.round(r.lat * 1e4) - bLat},${Math.round(r.lon * 1e4) - bLon}`;
  });
  lines.push(`${pin}|${pinDist ? distIdx.get(pinDist) : ''}|${bLat}|${bLon}|${flag}|${offices.join(';')}`);
}
console.log(JSON.stringify({ pins: lines.length, exact, atPin, atDistrict, lost: lost.length, leftOut: left.length, movedCentres, fromGeo, fromGroup, toTown, farBranch, namedPins: named.length, stillNone }));
const out = process.env.REPORT;
if (out) writeFileSync(out, [...named, '=== left out', ...left, '=== moved centres', ...moved.sort((a, b) => parseInt(b) - parseInt(a)), '=== towns', ...townNotes.sort((a, b) => parseInt(b) - parseInt(a)), '=== lost', ...lost].join('\n'));

if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify(rows.filter((r) => !r.drop)));
if (write) {
  let text = readFileSync(FILE, 'utf8');
  const i = text.indexOf('export const POST_OFFICE_DATA');
  text = `${text.slice(0, i)}export const POST_OFFICE_DATA: string = \`${lines.join('\n')}\`;\n`;
  const set = (key: string, v: number) => {
    text = text.replace(new RegExp(`"${key}": \\d+`), `"${key}": ${v}`);
  };
  set('pins', lines.length);
  set('offices', exact + atPin + atDistrict);
  set('officesWithOwnPoint', exact);
  set('officesAtPinCentre', atPin);
  set('officesAtDistrictCentre', atDistrict);
  text = text.replace(
    /\* AUTO-GENERATED by scripts\/build_india_post_offices\.ts[^\n]*\n/,
    '* AUTO-GENERATED by scripts/build_india_post_offices.ts, then scripts/clean_india_post_offices.ts — do not edit by hand.\n'
  );
  writeFileSync(FILE, text);
  console.log('written', text.length);
}
