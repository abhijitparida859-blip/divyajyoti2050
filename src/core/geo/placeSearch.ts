// ============================================================================
//  One search box for every place in India, offline:
//   - a 6-digit PIN lists every post office / village of that PIN at its own point;
//   - a name finds towns and districts (GeoNames catalog) and villages / post offices
//     (India Post), and still finds them when the spelling is off ("jagatsingpur",
//     "Kujanga", "Paradeep") — then it says "Did you mean …".
// ============================================================================

import type { PlaceLocation } from '../jataka/odisha_geography_db';
import { indicToLatinTokens, normalizeGeoDigits, postOfficeToPlace, searchPanIndiaOfflineAsync } from './indiaOfflineSearch';
import { getPinOffices, searchPostOffices, type OfficePrecision } from './postOffices';

export interface PlaceHit {
  place: PlaceLocation;
  /** Set for India Post offices: is the point the office's own (exact) or its PIN's centre. */
  precision?: OfficePrecision;
}

export interface SmartSearchResult {
  hits: PlaceHit[];
  /** Name the user probably meant when nothing matched as typed. */
  didYouMean?: string;
}

const isPin = (q: string) => /^[1-9][0-9]{5}$/.test(q);

export async function searchPlacesSmartAsync(rawQuery: string, limit = 24): Promise<SmartSearchResult> {
  const q = normalizeGeoDigits((rawQuery || '').trim());
  if (!q) return { hits: [] };

  if (isPin(q)) {
    const offices = await getPinOffices(q).catch(() => []);
    if (offices.length) {
      return { hits: offices.slice(0, Math.max(limit, 40)).map((o) => ({ place: postOfficeToPlace(o), precision: o.precision })) };
    }
    const fallback = await searchPanIndiaOfflineAsync(q, limit);
    return { hits: fallback.map((place) => ({ place })) };
  }

  const catalog = await searchPanIndiaOfflineAsync(q, limit);
  const hits: PlaceHit[] = catalog.map((place) => ({ place }));
  const seen = new Set(catalog.map((p) => `${p.name.en.toLowerCase()}|${p.pincode || ''}`));
  const seenNames = new Set(catalog.map((p) => p.name.en.toLowerCase()));

  const latin = indicToLatinTokens(q)
    .map((t) => t.toLowerCase())
    .filter((t) => /[a-z]/.test(t));
  let officeHits: Awaited<ReturnType<typeof searchPostOffices>> = [];
  for (const t of Array.from(new Set(latin)).slice(0, 3)) {
    const found = await searchPostOffices(t, limit).catch(() => []);
    officeHits = officeHits.concat(found);
  }
  officeHits.sort((a, b) => a.closeness - b.closeness);

  for (const h of officeHits) {
    if (hits.length >= limit) break;
    const place = postOfficeToPlace(h.office);
    const key = `${place.name.en.toLowerCase()}|${place.pincode || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push({ place, precision: h.office.precision });
  }

  let didYouMean: string | undefined;
  const typedLow = latin[0] || q.toLowerCase();
  const exactAnywhere =
    catalog.some((p) => p.name.en.toLowerCase().startsWith(typedLow)) ||
    officeHits.some((h) => h.closeness === 0);
  if (!exactAnywhere && officeHits.length) {
    const best = officeHits[0].office.name;
    if (!seenNames.has(best.toLowerCase()) || !catalog.length) didYouMean = best;
  }
  return { hits, didYouMean };
}
