/**
 * Head and sub post offices without a point of their own in India Post's list (Raghunathpur in
 * Jagatsinghpur stood 6 km off, on a village beside it): their town from GeoNames.
 *
 * Input: GeoNames' India file (https://download.geonames.org/export/dump/IN.zip, CC BY 4.0), unzipped.
 * Output: scripts/data/headOfficeTowns.ts, read by scripts/clean_india_post_offices.ts.
 *
 * Run:  GEONAMES_IN=<path of IN.txt> npx vite-node scripts/build_head_office_towns.ts
 *
 * A town is taken only when
 *  - it carries the office's name (same letters, or the same sound with at most a fifth changed),
 *  - it stands within reach of the PIN's own branch offices (8 to 25 km, by how far they spread);
 *    a PIN without two branches uses the head offices of its neighbour PINs, and then only the same letters count,
 *  - no other place of that name lies within 2.2 times that reach (more than 3.5 km from the first),
 *  - at least 3 of the 10 offices round it belong to the office's district.
 * Everything else is left as it was and counted. The run first tries the rule on the head offices
 * whose point is known and prints how far it is from the truth. On 22 Dec 2026: about 7,500 tried,
 * half within 0.5 km and 95 % within 5 km (the PIN's middle: half within 3.2 km, 71 % within 5 km).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { editDistance, haversineKm, isServiceOffice, loadPostOfficeIndex, placeKey, type PostOffice } from '../src/core/geo/postOffices';

interface Town {
  name: string;
  lat: number;
  lon: number;
  station: boolean;
  names: string[];
  keys: string[];
}
const source = process.env.GEONAMES_IN;
if (!source) throw new Error('GEONAMES_IN: path of the unzipped IN.txt');
const idx = await loadPostOfficeIndex();
const letters = (v: string) => v.toLowerCase().normalize('NFKD').replace(/\(.*?\)/g, '').replace(/[^a-z]/g, '');
const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const add = <T>(m: Map<string, T[]>, k: string, v: T) => {
  const l = m.get(k);
  if (l) l.push(v);
  else m.set(k, [v]);
};

// --- GeoNames: places people live in (not abandoned ones) and railway stations, in 0.2° cells ---
const towns = new Map<string, Town[]>();
for (const line of readFileSync(source, 'utf8').split('\n')) {
  const p = line.split('\t');
  if (p.length < 15) continue;
  const station = p[7] === 'RSTN';
  if (!station && (p[6] !== 'P' || /^PPL(Q|W|H|CH)$/.test(p[7]))) continue;
  const names = [...new Set([p[2], ...p[3].split(',')].map(letters).filter((n) => n.length >= 3))];
  const t: Town = { name: p[2], lat: +p[4], lon: +p[5], station, names, keys: [...new Set(names.map(placeKey))] };
  add(towns, `${Math.floor(t.lat * 5)},${Math.floor(t.lon * 5)}`, t);
}
const townsWithin = (la: number, lo: number, km: number) => {
  const k = Math.ceil(km / 20);
  const out: { t: Town; km: number }[] = [];
  for (let y = -k; y <= k; y++)
    for (let x = -k; x <= k; x++)
      for (const t of towns.get(`${Math.floor(la * 5) + y},${Math.floor(lo * 5) + x}`) || []) {
        const d = haversineKm(la, lo, t.lat, t.lon);
        if (d <= km) out.push({ t, km: d });
      }
  return out;
};

// --- India Post: offices with a point, by cell and by neighbour PINs ---
const placed = new Map<string, PostOffice[]>();
const headsBeside = new Map<string, PostOffice[]>();
const groupKey = (o: PostOffice) => `${o.pin.slice(0, 4)}|${o.stateEn}|${o.districtEn}`;
for (const o of idx.offices) {
  if (o.precision !== 'exact') continue;
  add(placed, `${Math.floor(o.lat * 10)},${Math.floor(o.lon * 10)}`, o);
  if (o.type !== 'b') add(headsBeside, groupKey(o), o);
}
const inDistrict = (t: Town, o: PostOffice) => {
  const l: { q: PostOffice; km: number }[] = [];
  for (let y = -2; y <= 2; y++)
    for (let x = -2; x <= 2; x++)
      for (const q of placed.get(`${Math.floor(t.lat * 10) + y},${Math.floor(t.lon * 10) + x}`) || [])
        if (q !== o) l.push({ q, km: haversineKm(t.lat, t.lon, q.lat, q.lon) });
  l.sort((a, b) => a.km - b.km);
  return l.slice(0, 10).filter(({ q }) => q.districtEn === o.districtEn && q.stateEn === o.stateEn).length >= 3;
};

/** "Keonjhar Bazar", "Faridabad City": the word that is not part of the town's name. */
const bare = (n: string) => letters(n.replace(/\b(bazar|bazaar|r\.?s|town|city|road|colony|kutchery|court|s\.?o|h\.?o)\b\.?/gi, ' '));

function townFor(o: PostOffice): { t: Town; how: string } | { why: string } {
  const own = letters(o.name);
  const plain = bare(o.name);
  if (own.length < 4 || isServiceOffice(o.name)) return { why: 'not a place name' };
  // Its own point, when it has one, is never used: the trial run must not know the answer.
  const mates = (idx.byPin.get(o.pin) || []).filter((m) => m !== o && m.precision === 'exact' && (m.lat !== o.lat || m.lon !== o.lon));
  let round = [...new Map(mates.map((m) => [`${m.lat},${m.lon}`, m])).values()];
  const alone = round.length < 2;
  if (alone) round = (headsBeside.get(groupKey(o)) || []).filter((m) => m.pin !== o.pin);
  if (round.length < (alone ? 3 : 2)) return { why: 'nothing round it' };
  const la = median(round.map((m) => m.lat));
  const lo = median(round.map((m) => m.lon));
  const spread = median(round.map((m) => haversineKm(m.lat, m.lon, la, lo)));
  const reach = Math.max(8, Math.min(25, 2 * spread + 3));
  const all = townsWithin(la, lo, reach * 2.2);
  let how = 'same letters';
  let found = all.filter(({ t }) => t.names.includes(own));
  if (!found.length && !alone && plain !== own && plain.length >= 5) {
    found = all.filter(({ t }) => t.names.includes(plain));
    how = 'without Bazar / City';
  }
  if (!found.length && !alone) {
    const key = placeKey(own);
    const max = Math.max(1, Math.floor(own.length * 0.2));
    if (key.length >= 3) found = all.filter(({ t }) => t.keys.includes(key) && t.names.some((n) => n[0] === own[0] && editDistance(n, own, max) <= max));
    how = 'same sound';
  }
  if (!found.length) return { why: 'name not found' };
  if (!found.some((f) => f.km <= reach)) return { why: 'too far' };
  const best = found.find((f) => !f.t.station) || found[0];
  if (found.some((f) => haversineKm(f.t.lat, f.t.lon, best.t.lat, best.t.lon) > 3.5)) return { why: 'several of that name' };
  if (!inDistrict(best.t, o)) return { why: 'other district' };
  return { t: best.t, how: alone ? `${how}, by neighbour PINs` : how };
}

// --- the trial on known points ---
const trial = new Map<string, number[]>();
const count = new Map<string, number>();
const lines: string[] = [];
for (const o of idx.offices) {
  if (o.type === 'b') continue;
  const r = townFor(o);
  if (o.precision === 'exact') {
    if ('t' in r) for (const k of [r.how, 'all']) (trial.get(k) || trial.set(k, []).get(k)!).push(haversineKm(o.lat, o.lon, r.t.lat, r.t.lon));
    continue;
  }
  const k = 't' in r ? `taken: ${r.how}` : `left: ${r.why}`;
  count.set(k, (count.get(k) || 0) + 1);
  if ('t' in r) lines.push(`${o.pin}|${o.name}|${r.t.lat.toFixed(4)}|${r.t.lon.toFixed(4)}|${r.t.name}`);
}
for (const [k, v] of trial) {
  v.sort((a, b) => a - b);
  const share = (km: number) => `${((v.filter((x) => x <= km).length / v.length) * 100).toFixed(1)} %`;
  console.log(`trial, ${k}: ${v.length}, half within ${v[v.length >> 1].toFixed(2)} km, within 5 km ${share(5)}, within 10 km ${share(10)}`);
}
console.log(Object.fromEntries(count));
const dir = resolve(__dirname, 'data');
mkdirSync(dir, { recursive: true });
writeFileSync(
  resolve(dir, 'headOfficeTowns.ts'),
  `/** AUTO-GENERATED by scripts/build_head_office_towns.ts from GeoNames (CC BY 4.0): do not edit by hand. PIN|office|lat|lon|GeoNames name */\nexport const HEAD_OFFICE_TOWNS = \`${lines.sort().join('\n')}\`;\n`
);
console.log('written', lines.length);
