// ============================================================================
//  One search box for every place in India, offline:
//   - a 6-digit PIN lists every post office / village of that PIN at its own point;
//   - a name finds towns and districts (GeoNames catalog) and villages / post offices
//     (India Post), and still finds them when the spelling is off ("jagatsingpur",
//     "Kujanga", "Paradeep") — then it says "Did you mean …";
//   - "Rampur Unnao" or "रामपुर, उत्तर प्रदेश" finds the Rampur of that district or state,
//     and villages of one name are listed nearest to the user's place first.
// ============================================================================

import type { PlaceLocation } from '../jataka/odisha_geography_db';
import { getAllIndiaStatesSync, indicToLatinTokens, normalizeGeoDigits, postOfficeToPlace, searchPanIndiaOfflineAsync } from './indiaOfflineSearch';
import { ALL_OFFICIAL_DISTRICTS_FLAT } from './indiaOfficialDistricts';
import { getPinOffices, haversineKm, isServiceOffice, placeKey, searchPostOffices, type OfficePrecision, type OfficeSearchHit } from './postOffices';

export interface PlaceHit {
  place: PlaceLocation;
  /** Set for India Post offices: is the point the office's own (exact) or its PIN's centre. */
  precision?: OfficePrecision;
}

export interface SmartSearchResult {
  hits: PlaceHit[];
  /** Name the user probably meant when nothing matched as typed. */
  didYouMean?: string;
  /** More places have this very name than are listed: the user should add the district. */
  more?: boolean;
}

/** Rows a search box should ask for: enough villages of one name, still quick to draw. */
export const PLACE_SEARCH_ROWS = 60;

const isPin = (q: string) => /^[1-9][0-9]{5}$/.test(q);

/** "rampur unnao" → rampur in Unnao district; "रामपुर, उत्तर प्रदेश" → रामपुर in that state. */
export function splitPlaceAndRegion(q: string): { name: string; regions: { stateEn: string; districtEn?: string }[] } | null {
  const words = q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  for (let k = Math.min(6, words.length - 1); k >= 1; k--) {
    const tail = words.slice(-k).join(' ');
    if (tail.length < 2) continue;
    const name = words.slice(0, -k).join(' ');
    if (name.length < 2) continue;
    const state = getAllIndiaStatesSync().find((s) => s.en.toLowerCase() === tail || s.hi === tail || s.or === tail);
    const regions: { stateEn: string; districtEn?: string }[] = ALL_OFFICIAL_DISTRICTS_FLAT.filter(
      (d) => d.enLow === tail || d.hiLow === tail || d.orLow === tail || d.aliasesLow.includes(tail)
    ).map((d) => ({ stateEn: d.stateEn, districtEn: d.en }));
    if (state) regions.push({ stateEn: state.en });
    if (regions.length) return { name, regions };
  }
  return null;
}

const latinOf = (q: string): string[] =>
  Array.from(new Set(indicToLatinTokens(q).map((t) => t.toLowerCase()).filter((t) => /[a-z]/.test(t)))).slice(0, 3);

export async function searchPlacesSmartAsync(
  rawQuery: string,
  limit = PLACE_SEARCH_ROWS,
  near?: { lat: number; lon: number }
): Promise<SmartSearchResult> {
  const q = normalizeGeoDigits((rawQuery || '').trim());
  if (!q) return { hits: [] };

  if (isPin(q)) {
    const offices = await getPinOffices(q).catch(() => []);
    if (offices.length) {
      // Every village of the PIN; a head office and a branch of the same name are one row.
      const rows = new Map<string, PlaceHit>();
      for (const o of offices) {
        const place = postOfficeToPlace(o);
        const old = rows.get(place.id);
        if (!old || (old.precision !== 'exact' && o.precision === 'exact')) rows.set(place.id, { place, precision: o.precision });
      }
      return { hits: Array.from(rows.values()) };
    }
    const fallback = await searchPanIndiaOfflineAsync(q, limit);
    return { hits: fallback.map((place) => ({ place })) };
  }

  const catalog = await searchPanIndiaOfflineAsync(q, 25);
  if (/^[0-9]+$/.test(q)) return { hits: catalog.map((place) => ({ place })) };

  const latin = latinOf(q);
  const officesFor = async (tokens: string[], regions?: { stateEn: string; districtEn?: string }[]): Promise<OfficeSearchHit[]> => {
    let list: OfficeSearchHit[] = [];
    for (const t of tokens) list = list.concat(await searchPostOffices(t, limit + 1, { regions, near }).catch(() => []));
    // "Ndc Vijayawada" or "Collectorate Unnao" is an office, not a place to be born or live in.
    const service = isServiceOffice(q);
    return list
      .filter((h) => service || !isServiceOffice(h.office.name))
      .sort((a, b) => a.closeness - b.closeness || a.part - b.part);
  };
  const officeHits = await officesFor(latin);
  const split = splitPlaceAndRegion(q);
  const regional = split ? (await officesFor(latinOf(split.name), split.regions)).filter((h) => h.closeness < 2) : [];

  const hits: PlaceHit[] = [];
  const seen = new Set<string>();
  const push = (place: PlaceLocation, precision?: OfficePrecision) => {
    const low = place.name.en.toLowerCase();
    // One town once: the catalog can hold it twice, or again as its own district (Bhuj / Kutch).
    if (
      !place.pincode &&
      hits.some((h) => {
        if (h.place.pincode) return false;
        const km = haversineKm(h.place.latitude, h.place.longitude, place.latitude, place.longitude);
        return h.place.name.en.toLowerCase() === low ? km < 10 : km < 0.5 && !latin.some((t) => low.startsWith(t));
      })
    ) return;
    const key = `${low}|${place.pincode || place.id}`;
    if (seen.has(key)) return;
    // The post office of a town already listed is the same place.
    if (
      place.pincode &&
      hits.some((h) => !h.place.pincode && h.place.name.en.toLowerCase() === low && haversineKm(h.place.latitude, h.place.longitude, place.latitude, place.longitude) < 5)
    ) return;
    seen.add(key);
    hits.push({ place, precision });
  };
  const pushOffice = (h: OfficeSearchHit) => push(postOfficeToPlace(h.office), h.office.precision);

  const typed = q.toLowerCase();
  const sameName = (p: PlaceLocation) =>
    latin.includes(p.name.en.toLowerCase()) || p.name.hi === typed || p.name.or === typed || p.name.en.toLowerCase() === typed;
  const towns = catalog.filter((p) => !p.pincode);
  towns.filter(sameName).forEach((p) => push(p));
  regional.forEach(pushOffice);
  if (split) {
    const inRegion = (p: PlaceLocation) =>
      split.regions.some((r) => r.stateEn === p.state.en && (!r.districtEn || r.districtEn === p.district?.en));
    const own = latinOf(split.name);
    (await searchPanIndiaOfflineAsync(split.name, 40))
      .filter((p) => !p.pincode && inRegion(p) && own.some((t) => p.name.en.toLowerCase().startsWith(t)))
      .forEach((p) => {
        push(p);
        // The town of that name before its villages.
        const last = hits[hits.length - 1];
        if (last.place === p) hits.unshift(hits.pop() as PlaceHit);
      });
  }
  towns.slice(0, 8).forEach((p) => push(p));
  const exact = officeHits.filter((h) => h.closeness === 0 && h.part < 2);
  exact.forEach(pushOffice);
  const found = officeHits.some((h) => h.closeness === 0 && h.part < 2) || towns.some(sameName);
  for (const p of catalog) {
    if (!p.pincode) {
      push(p);
      continue;
    }
    if (isServiceOffice(p.name.en) && !isServiceOffice(q)) continue;
    if (found && !latin.some((t) => p.name.en.toLowerCase().includes(t)) && !sameName(p)) continue;
    // The GeoNames row knows only the middle of the PIN: take the village's own point.
    const own = (await getPinOffices(p.pincode).catch(() => [])).filter((o) => placeKey(o.name) === placeKey(p.name.en));
    const best = own.find((o) => o.precision === 'exact') || own[0];
    if (best) push(postOfficeToPlace(best), best.precision);
    else push(p, 'pin');
  }
  // Other spellings help only when the name itself was not found; else a few of them are enough.
  officeHits.filter((h) => h.closeness === 0).forEach(pushOffice);
  officeHits.filter((h) => h.closeness === 1 || (!found && h.closeness === 2)).slice(0, found ? 6 : limit).forEach(pushOffice);

  // "Rampur Unnao": only what lies in Unnao, unless the whole text is itself a place's name.
  const wholeName = towns.some(sameName) || officeHits.some((h) => h.closeness === 0 && h.part < 2);
  if (split && !wholeName) {
    const inside = hits.filter(({ place }) => split.regions.some((r) => r.stateEn === place.state.en && (!r.districtEn || r.districtEn === place.district?.en)));
    if (inside.length) return { hits: inside.slice(0, limit), more: inside.length > limit };
  }

  let didYouMean: string | undefined;
  const typedLow = latin[0] || typed;
  const exactAnywhere =
    regional.length > 0 ||
    catalog.some((p) => p.name.en.toLowerCase().startsWith(typedLow)) ||
    officeHits.some((h) => h.closeness === 0);
  if (!exactAnywhere && officeHits.length) {
    const best = officeHits[0].office.name;
    if (!catalog.length || !catalog.some((p) => p.name.en.toLowerCase() === best.toLowerCase())) didYouMean = best;
  }
  return { hits: hits.slice(0, limit), didYouMean, more: officeHits.filter((h) => h.closeness === 0 && h.part === 0).length > limit };
}
