// ============================================================================
//  Birth place helpers shared by the Kundali and Milan forms:
//   - "born where I am now": the phone's GPS, or a plain reason when it does not work
//     (never the saved city or Puri instead of it);
//   - the time zone of any point, also for our neighbours: Kathmandu, Dhaka and Lahore lie
//     inside the box drawn round India, but their clocks are not Indian time;
//   - the one place that really matches a typed name or PIN (never "the first row").
// ============================================================================

import { findNearestAllIndiaLocationAsync, type PlaceLocation } from '../jataka/odisha_geography_db';
import { getStateTrilingualName, inferStateFromLocation } from '../panjika/odia_calendar_engine';
import { BIRTH_ZONES, INDIA_TZ, guessBirthZone, isInIndiaBounds, zoneStandardOffsetHours } from './birthTimeZone';
import { GPS_FAIL_TEXT, gpsFailHelp, type DeviceEnv } from './deviceLocation';
import { requestMobileGPSLocation } from './mobileLocationService';

type Tri = { or: string; hi: string; en: string };

export interface PointZone {
  timezone: number;
  /** Only for a point abroad. */
  tzName?: string;
}

const asZone = (tzName: string): PointZone =>
  tzName === INDIA_TZ ? { timezone: 5.5 } : { timezone: zoneStandardOffsetHours(tzName), tzName };

const nearestZone = (lat: number, lon: number, near: { place: PlaceLocation; outsideIndia?: boolean }): PointZone => {
  if (near.outsideIndia && near.place.tzName) return asZone(near.place.tzName);
  return asZone(guessBirthZone(lat, lon));
};

/** Clock of any point: India's, or the zone (and country) of the nearest big city abroad. */
export async function zoneOfPoint(lat: number, lon: number): Promise<{ zone: PointZone; country?: Tri }> {
  const near = await findNearestAllIndiaLocationAsync(lat, lon);
  const zone = nearestZone(lat, lon, near);
  return zone.tzName ? { zone, country: near.outsideIndia ? near.place.state : countryOfZone(zone.tzName) } : { zone };
}

/** Name of the country a listed zone belongs to, for a birth place abroad that was typed in. */
export function countryOfZone(tzName: string): Tri {
  const z = BIRTH_ZONES.find((x) => x.id === tzName);
  return z ? { en: z.en, hi: z.hi, or: z.or } : { en: 'Abroad', hi: 'विदेश', or: 'ବିଦେଶ' };
}

/**
 * State (or country) of a birth place that was kept without it: the last Kundali, a saved profile, a
 * shared link. `inferStateFromLocation` answers "Odisha" when it knows nothing, which wrote
 * "London, Odisha" for a birth abroad.
 */
export function stateOfKeptPlace(p: { id?: string; name?: string; lat: number; lon: number; tzName?: string }): Tri {
  const abroad = p.tzName ? p.tzName !== INDIA_TZ : !isInIndiaBounds(p.lat, p.lon);
  if (abroad) return countryOfZone(p.tzName ?? guessBirthZone(p.lat, p.lon));
  return getStateTrilingualName(inferStateFromLocation({ id: p.id, nameEn: p.name, lat: p.lat, lon: p.lon }));
}

export type GpsBirthPlace = { ok: true; place: PlaceLocation } | { ok: false; note: Tri };

/** The place where the phone is now, ready to use as a birth place. A failure changes nothing. */
export async function locateBirthPlace(env?: DeviceEnv): Promise<GpsBirthPlace> {
  const res = await requestMobileGPSLocation(env);
  if (!res.success) {
    const title = res.reason ? GPS_FAIL_TEXT[res.reason].title : res.message;
    const help = res.reason ? gpsFailHelp(res.reason) : null;
    const say = (l: keyof Tri) => (help ? `${title[l]} — ${help[l]}` : title[l]);
    return { ok: false, note: { or: say('or'), hi: say('hi'), en: say('en') } };
  }
  const { lat, lon, id } = res.location;
  const near = await findNearestAllIndiaLocationAsync(lat, lon);
  const known = near.distanceKm < 250;
  const bare = (t: Tri): Tri => ({ or: t.or.split(' (')[0], hi: t.hi.split(' (')[0], en: t.en.split(' (')[0] });
  const name = bare(near.place.name);
  return {
    ok: true,
    place: {
      id,
      name: known
        ? { en: `${name.en} (Live GPS)`, hi: `${name.hi} (लाइव GPS)`, or: `${name.or} (GPS)` }
        : { en: 'Current GPS Location', hi: 'वर्तमान GPS स्थान', or: 'ବର୍ତ୍ତମାନ GPS ସ୍ଥାନ' },
      district: known ? (near.place.district ? bare(near.place.district) : name) : undefined,
      state: known
        ? near.place.state
        : isInIndiaBounds(lat, lon)
          ? getStateTrilingualName(inferStateFromLocation({ lat, lon }))
          : { en: 'Abroad', hi: 'विदेश', or: 'ବିଦେଶ' },
      latitude: lat,
      longitude: lon,
      ...nearestZone(lat, lon, near),
      pincode: near.outsideIndia ? undefined : near.place.pincode,
    },
  };
}

export interface TypedPlace {
  name?: string;
  pin?: string;
  stateEn?: string;
  /** District in any of the three languages. */
  district?: string;
}

/**
 * The found place that is the one typed: the same PIN, or the very same name (in any of the three
 * languages). Among several of one name the typed district, then the typed state, decides. Null when
 * nothing really matches: a place that only looks similar must not be taken without a word.
 */
export function pickTypedPlace(hits: readonly PlaceLocation[], typed: TypedPlace): PlaceLocation | null {
  const name = (typed.name || '').trim().toLowerCase();
  const pin = (typed.pin || '').trim();
  const isName = (p: PlaceLocation) =>
    name !== '' && [p.name.en, p.name.hi, p.name.or].some((n) => n && (n.toLowerCase() === name || n.split(' (')[0].toLowerCase() === name));
  if (pin) {
    const ofPin = hits.filter((p) => p.pincode === pin);
    return ofPin.find(isName) || ofPin[0] || null;
  }
  const same = hits.filter(isName);
  const dist = (typed.district || '').trim().toLowerCase();
  return (
    (dist && same.find((p) => p.district && [p.district.en, p.district.hi, p.district.or].some((d) => d.toLowerCase() === dist))) ||
    same.find((p) => p.state.en === typed.stateEn) ||
    same[0] ||
    null
  );
}

/** Latitude and longitude as typed, or null when they are not a point on the Earth. */
export function readTypedPoint(latText: string, lonText: string): { lat: number; lon: number } | null {
  const num = (s: string) => (/^\s*-?\d+(\.\d+)?\s*$/.test(s) ? Number(s) : NaN);
  const lat = num(latText);
  const lon = num(lonText);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89.9 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}

export const BAD_POINT_TEXT: Tri = {
  or: 'ଅକ୍ଷାଂଶ ଓ ଦ୍ରାଘିମା ଠିକ୍ ନାହିଁ। ଗାଁ କିମ୍ବା PIN ରୁ ଖୋଜନ୍ତୁ, ନଚେତ୍ ଜିଲ୍ଲା ବାଛନ୍ତୁ।',
  hi: 'अक्षांश और देशांतर ठीक नहीं हैं। गाँव या पिनकोड से खोजें, या ज़िला चुनें।',
  en: 'Latitude and longitude are not right. Find them from the village or PIN, or pick the district.',
};

export const NO_TYPED_PLACE_TEXT: Tri = {
  or: 'ଠିକ୍ ଏହି ନାମ ବା PIN ମିଳିଲା ନାହିଁ। ବନାନ ଦେଖନ୍ତୁ, ନଚେତ୍ ତଳୁ ରାଜ୍ୟ ଓ ଜିଲ୍ଲା ବାଛନ୍ତୁ।',
  hi: 'ठीक यही नाम या पिनकोड नहीं मिला। स्पेलिंग देखें, या राज्य और ज़िला चुनें।',
  en: 'This very name or PIN was not found. Check the spelling, or pick the state and district.',
};

/** Shown under a long list of places with one name. */
export const MANY_PLACES_TEXT: Tri = {
  or: 'ଏହି ନାମର ବହୁତ ସ୍ଥାନ ଅଛି। ନିଜର ନ ମିଳିଲେ ଜିଲ୍ଲା ମଧ୍ୟ ଲେଖନ୍ତୁ, ଯେପରି: Rampur Unnao',
  hi: 'इस नाम की बहुत जगहें हैं। अपनी न दिखे तो साथ में ज़िला भी लिखें, जैसे: रामपुर उन्नाव',
  en: 'Many places have this name. If yours is not here, add the district, for example: Rampur Unnao',
};
